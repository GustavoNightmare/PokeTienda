"""Confirmación de compras: una sola transacción con bloqueos de fila.

Pasos (si cualquiera falla, se hace rollback y no queda nada a medias):
1. Bloquear la fila del usuario (SELECT ... FOR UPDATE). Así las compras del mismo
   usuario se procesan una a una y el saldo no puede quedar negativo.
2. Si ya existe un pedido con la misma clave de idempotencia, devolverlo (no se cobra de nuevo).
3. Bloquear los Pokémon del pedido en orden de id (evita interbloqueos) y validar
   que existan, estén activos y tengan stock suficiente.
4. Calcular el total con los precios actuales de la base de datos.
5. Validar el saldo, descontar créditos y stock, registrar el pedido y sus detalles
   (con el precio unitario vigente) y acreditar los Pokémon al inventario.
"""

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.esquemas.pedido import PedidoCrear
from app.modelos import DetallePedido, Pedido, Pokemon, PokemonAdquirido, Usuario


def confirmar_compra(sesion: Session, usuario_id: int, solicitud: PedidoCrear) -> tuple[Pedido, bool]:
    """Devuelve (pedido, creado). creado=False si era un reintento de una compra ya registrada."""
    try:
        usuario = sesion.execute(
            select(Usuario).where(Usuario.id == usuario_id).with_for_update().execution_options(populate_existing=True)
        ).scalar_one()

        existente = sesion.execute(
            select(Pedido).where(
                Pedido.usuario_id == usuario_id, Pedido.clave_idempotencia == solicitud.clave_idempotencia
            )
        ).scalar_one_or_none()
        if existente is not None:
            sesion.commit()
            return existente, False

        cantidades = {item.pokemon_id: item.cantidad for item in solicitud.items}
        pokemons = {
            p.id: p
            for p in sesion.execute(
                select(Pokemon)
                .where(Pokemon.id.in_(cantidades))
                .order_by(Pokemon.id)
                .with_for_update()
                .execution_options(populate_existing=True)
            ).scalars()
        }

        for pokemon_id, cantidad in cantidades.items():
            pokemon = pokemons.get(pokemon_id)
            if pokemon is None:
                raise HTTPException(status.HTTP_404_NOT_FOUND, f"El Pokémon #{pokemon_id} no existe.")
            if not pokemon.activo:
                raise HTTPException(status.HTTP_409_CONFLICT, f"{pokemon.nombre} ya no está disponible en el catálogo.")
            if pokemon.stock < cantidad:
                raise HTTPException(
                    status.HTTP_409_CONFLICT,
                    f"No hay suficiente stock de {pokemon.nombre} (disponible: {pokemon.stock}).",
                )

        total = sum(pokemons[pid].precio * cantidad for pid, cantidad in cantidades.items())
        if usuario.creditos < total:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                f"Saldo insuficiente. Necesitas {total} créditos y tienes {usuario.creditos}.",
            )

        usuario.creditos -= total
        for pokemon_id, cantidad in cantidades.items():
            pokemons[pokemon_id].stock -= cantidad

        datos = solicitud.datos_entrega
        pedido = Pedido(
            usuario_id=usuario.id,
            usuario=usuario,
            estado="Confirmado",
            total=total,
            nombre_destinatario=datos.nombre_destinatario,
            telefono=datos.telefono,
            ciudad=datos.ciudad,
            direccion=datos.direccion,
            notas=datos.notas,
            clave_idempotencia=solicitud.clave_idempotencia,
            detalles=[
                DetallePedido(
                    pokemon_id=pid,
                    nombre=pokemons[pid].nombre,
                    imagen=pokemons[pid].imagen,
                    precio_unitario=pokemons[pid].precio,
                    cantidad=cantidad,
                )
                for pid, cantidad in cantidades.items()
            ],
        )
        sesion.add(pedido)
        sesion.flush()

        # Inventario: suma si ya tenía ese Pokémon (UPSERT atómico en PostgreSQL).
        for pokemon_id, cantidad in cantidades.items():
            sentencia = insert(PokemonAdquirido).values(
                usuario_id=usuario.id, pokemon_id=pokemon_id, cantidad=cantidad, ultima_compra=func.now()
            )
            sesion.execute(
                sentencia.on_conflict_do_update(
                    index_elements=[PokemonAdquirido.usuario_id, PokemonAdquirido.pokemon_id],
                    set_={"quantity": PokemonAdquirido.cantidad + sentencia.excluded.quantity, "last_purchase_at": func.now()},
                )
            )

        sesion.commit()
        sesion.refresh(pedido)
        return pedido, True
    except Exception:
        sesion.rollback()
        raise
