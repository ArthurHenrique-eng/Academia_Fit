from flask import Blueprint, request, jsonify, session

from extensions import db
from models import Produto, PedidoProduto

produtos_bp = Blueprint("produtos", __name__)

CATEGORIAS_VALIDAS = {"alimentacao", "suplementos", "equipamentos"}


@produtos_bp.get("/produtos")
def listar_produtos():
    """
    Hoje o catálogo de produtos.html está hardcoded no HTML, com
    filtro feito no client (produtos.js) via data-category. Este
    endpoint permite passar a buscar do banco, com o mesmo filtro
    disponível via query string: /api/produtos?categoria=suplementos
    """
    categoria = request.args.get("categoria")
    if categoria and categoria not in CATEGORIAS_VALIDAS:
        return jsonify({"erro": "Categoria inválida."}), 400

    query = Produto.query.filter_by(ativo=True)
    if categoria:
        query = query.filter_by(categoria=categoria)

    produtos = query.order_by(Produto.categoria, Produto.id).all()

    return jsonify(
        [
            {
                "id": p.id,
                "categoria": p.categoria,
                "nome": p.nome,
                "descricao": p.descricao,
                "preco": float(p.preco),
                "emoji": p.emoji,
            }
            for p in produtos
        ]
    ), 200


@produtos_bp.post("/produtos/pedidos")
def criar_pedido():
    """
    Criado quando o aluno logado clica "Comprar" em produtos.html.
    Exige login — visitante não logado não consegue pedir produto.
    """
    usuario_id = session.get("usuario_id")
    if not usuario_id:
        return jsonify({"erro": "Você precisa estar logado para comprar."}), 401

    data = request.get_json(silent=True) or {}
    produto_id = data.get("produtoId")
    quantidade = data.get("quantidade", 1)

    produto = Produto.query.filter_by(id=produto_id, ativo=True).first() if produto_id else None
    if not produto:
        return jsonify({"erro": "Produto não encontrado."}), 404

    try:
        quantidade = int(quantidade)
        if quantidade <= 0:
            raise ValueError
    except (TypeError, ValueError):
        return jsonify({"erro": "Quantidade inválida."}), 400

    pedido = PedidoProduto(
        usuario_id=usuario_id,
        produto_id=produto.id,
        quantidade=quantidade,
        preco_unitario=produto.preco,  # trava o preço no momento da compra
    )
    db.session.add(pedido)
    db.session.commit()

    return jsonify({"mensagem": "Pedido registrado com sucesso.", "pedidoId": pedido.id}), 201