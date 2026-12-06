"""Modelos ORM. Atributos en español; tablas y columnas según el modelo relacional (inglés)."""

from app.modelos.categoria import Categoria
from app.modelos.favorito import Favorito
from app.modelos.inventario import PokemonAdquirido
from app.modelos.pedido import DetallePedido, Pedido
from app.modelos.pokemon import Pokemon, PokemonCategoria
from app.modelos.usuario import Usuario

__all__ = ["Categoria", "Favorito", "DetallePedido", "Pedido", "Pokemon", "PokemonAdquirido", "PokemonCategoria", "Usuario"]
