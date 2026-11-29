import { chamarApi } from "../../services/api.js";
import { supabase } from "../../services/supabase-client.js";

const API_URL = "https://projeto-extensao-i.onrender.com";
const mensagemCarregamento = document.getElementById("mensagem-carregamento");
const conteudoAnuncio = document.getElementById("conteudo-anuncio");
const formularioInteresse = document.getElementById("form-interesse");
const botaoInteresse = document.getElementById("botao-interesse");
const mensagemInteresse = document.getElementById("mensagem-interesse");
const acoesAnunciante = document.getElementById("acoes-anunciante");
const botaoEditarAnuncio = document.getElementById("botao-editar-anuncio");
const formularioEdicao = document.getElementById("form-editar-anuncio");
const mensagemEdicao = document.getElementById("mensagem-edicao");

let anuncioAtual = null;
let sessaoAtual = null;

if (window.lucide) {
  window.lucide.createIcons();
}

function atualizarCabecalho(session) {
  sessaoAtual = session;
  const logado = Boolean(session);

  document.querySelectorAll(".apenas-logado").forEach((elemento) => {
    elemento.hidden = !logado;
  });

  const entrar = document.getElementById("entrar-home");
  if (entrar) entrar.hidden = logado;
  atualizarBotaoInteresse();
}

function atualizarAcoesAnunciante() {
  if (!anuncioAtual || !acoesAnunciante) return;

  const ehAnunciante = sessaoAtual?.user.id === anuncioAtual.doador_id;
  const encerrado = ["cancelado", "concluido"].includes(anuncioAtual.status);
  acoesAnunciante.hidden = !ehAnunciante || encerrado;
}

function atualizarBotaoInteresse() {
  atualizarAcoesAnunciante();
  if (!anuncioAtual || !formularioInteresse || !botaoInteresse || !mensagemInteresse) return;

  formularioInteresse.hidden = false;
  botaoInteresse.disabled = false;
  botaoInteresse.textContent = "Registrar interesse";
  mensagemInteresse.textContent = "";

  if (sessaoAtual?.user.id === anuncioAtual.doador_id) {
    formularioInteresse.hidden = true;
    mensagemInteresse.textContent =
      "Você é o anunciante deste item e não pode registrar interesse nele.";
  } else if (anuncioAtual.status !== "ativo") {
    botaoInteresse.disabled = true;
    mensagemInteresse.textContent = "Este anúncio não está mais disponível para interesse.";
  } else if (!sessaoAtual) {
    botaoInteresse.textContent = "Entrar para registrar interesse";
  }
}

function renderizarDadosAnuncio() {
  document.getElementById("titulo-anuncio").textContent = anuncioAtual.titulo;
  document.getElementById("anunciante").textContent = anuncioAtual.doador_nome;
  document.getElementById("categoria-anuncio").textContent = anuncioAtual.categoria;
  document.getElementById("quantidade-anuncio").textContent =
    String(anuncioAtual.quantidade);
  document.getElementById("cidade-anuncio").textContent = anuncioAtual.cidade;
  document.getElementById("bairro-anuncio").textContent =
    anuncioAtual.bairro || "Não informado";
  document.getElementById("descricao-anuncio").textContent =
    anuncioAtual.descricao || "Sem descrição.";
}

function renderizarImagensAnuncio() {
  const galeria = document.getElementById("galeria-imagens");
  galeria.replaceChildren();

  const imagens = Array.isArray(anuncioAtual.imagens)
    ? anuncioAtual.imagens
    : [];
  galeria.hidden = imagens.length === 0;
  imagens.forEach((caminho, indice) => {
    const { data: { publicUrl } } = supabase.storage
      .from("anuncios")
      .getPublicUrl(caminho);
    const imagem = document.createElement("img");
    imagem.src = publicUrl;
    imagem.alt = `Imagem ${indice + 1} de ${anuncioAtual.titulo}`;
    imagem.loading = "lazy";
    imagem.addEventListener("error", () => {
      imagem.remove();
      if (!galeria.children.length) galeria.hidden = true;
    }, { once: true });
    galeria.appendChild(imagem);
  });
}

function preencherFormularioEdicao() {
  const campoCategoria = document.getElementById("editar-categoria");
  const categoriaExistente = Array.from(campoCategoria.options)
    .some((opcao) => opcao.value === anuncioAtual.categoria);
  if (!categoriaExistente) {
    const opcao = document.createElement("option");
    opcao.value = anuncioAtual.categoria;
    opcao.textContent = anuncioAtual.categoria;
    campoCategoria.add(opcao);
  }

  document.getElementById("editar-titulo").value = anuncioAtual.titulo;
  campoCategoria.value = anuncioAtual.categoria;
  document.getElementById("editar-quantidade").value = anuncioAtual.quantidade;
  document.getElementById("editar-cidade").value = anuncioAtual.cidade;
  document.getElementById("editar-bairro").value = anuncioAtual.bairro || "";
  document.getElementById("editar-descricao").value = anuncioAtual.descricao || "";
}

async function salvarEdicao(evento) {
  evento.preventDefault();
  if (!anuncioAtual) return;

  const dados = {
    titulo: document.getElementById("editar-titulo").value.trim(),
    categoria: document.getElementById("editar-categoria").value,
    quantidade: Number(document.getElementById("editar-quantidade").value),
    cidade: document.getElementById("editar-cidade").value.trim(),
    bairro: document.getElementById("editar-bairro").value.trim(),
    descricao: document.getElementById("editar-descricao").value.trim(),
  };
  const botaoSalvar = formularioEdicao.querySelector('button[type="submit"]');
  botaoSalvar.disabled = true;
  mensagemEdicao.textContent = "Salvando alterações...";

  try {
    await chamarApi(`/anuncios/${encodeURIComponent(anuncioAtual.id)}`, {
      method: "PATCH",
      body: JSON.stringify(dados),
    });
    Object.assign(anuncioAtual, dados);
    renderizarDadosAnuncio();
    formularioEdicao.hidden = true;
    botaoEditarAnuncio.hidden = false;
    mensagemEdicao.textContent = "Anúncio atualizado com sucesso.";
  } catch (erro) {
    mensagemEdicao.textContent = `Não foi possível atualizar o anúncio: ${erro.message}`;
  } finally {
    botaoSalvar.disabled = false;
  }
}

async function registrarInteresse(evento) {
  evento.preventDefault();
  if (!anuncioAtual || !botaoInteresse || !mensagemInteresse) return;

  if (!sessaoAtual) {
    window.location.href = "../login/login.html";
    return;
  }

  if (sessaoAtual.user.id === anuncioAtual.doador_id) {
    atualizarBotaoInteresse();
    return;
  }

  botaoInteresse.disabled = true;
  mensagemInteresse.textContent = "Enviando seu interesse...";

  try {
    await chamarApi(`/anuncios/${encodeURIComponent(anuncioAtual.id)}/interesses`, {
      method: "POST",
      body: JSON.stringify({
        mensagem: document.getElementById("mensagem-solicitacao").value.trim() || null,
      }),
    });
    document.getElementById("mensagem-solicitacao").disabled = true;
    botaoInteresse.textContent = "Interesse registrado";
    mensagemInteresse.textContent = "Seu interesse foi enviado ao anunciante.";
  } catch (erro) {
    mensagemInteresse.textContent = erro.message;
    botaoInteresse.disabled = false;
  }
}

async function carregarAnuncio() {
  const anuncioId = new URLSearchParams(window.location.search).get("id");
  if (!anuncioId) {
    mensagemCarregamento.textContent = "O identificador do anúncio não foi informado.";
    return;
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    atualizarCabecalho(session);

    const resposta = await fetch(
      `${API_URL}/anuncios/${encodeURIComponent(anuncioId)}`,
    );
    if (!resposta.ok) {
      throw new Error(
        resposta.status === 404
          ? "Anúncio não encontrado ou indisponível."
          : `Não foi possível carregar o anúncio (${resposta.status}).`,
      );
    }

    anuncioAtual = await resposta.json();
    renderizarDadosAnuncio();
    renderizarImagensAnuncio();

    mensagemCarregamento.hidden = true;
    conteudoAnuncio.hidden = false;
    atualizarBotaoInteresse();
  } catch (erro) {
    mensagemCarregamento.textContent = erro.message;
    console.error("Erro ao carregar detalhes do anúncio:", erro);
  }
}

formularioInteresse.addEventListener("submit", registrarInteresse);
botaoEditarAnuncio.addEventListener("click", () => {
  preencherFormularioEdicao();
  mensagemEdicao.textContent = "";
  formularioEdicao.hidden = false;
  botaoEditarAnuncio.hidden = true;
});
document.getElementById("botao-cancelar-edicao").addEventListener("click", () => {
  formularioEdicao.hidden = true;
  botaoEditarAnuncio.hidden = false;
  mensagemEdicao.textContent = "";
});
formularioEdicao.addEventListener("submit", salvarEdicao);

supabase.auth.onAuthStateChange((_evento, session) => {
  atualizarCabecalho(session);
});

carregarAnuncio();
