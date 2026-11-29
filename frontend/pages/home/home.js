import { supabase } from "../../services/supabase-client.js";
import "../../services/notificacoes.js";

const API_URL = "https://projeto-extensao-i.onrender.com";
const gradeAnuncios = document.getElementById("grade-doacoes");
const mensagemAnuncios = document.getElementById("mensagem-anuncios");
const tituloAnuncios = document.getElementById("titulo-anuncios");
const pesquisaAnuncios = document.getElementById("pesquisa-anuncios");
let requisicaoAnunciosAtual = 0;
let anunciosCarregados = [];
let categoriaAnunciosAtual = "";
let carregandoAnuncios = false;

if (pesquisaAnuncios) {
  pesquisaAnuncios.value = new URLSearchParams(window.location.search).get("q") ?? "";
}

if (window.lucide) {
  window.lucide.createIcons();
}

async function configurarSessaoNaHome() {
  const { data: { session } } = await supabase.auth.getSession();
  const logado = Boolean(session);

  document.querySelectorAll(".apenas-logado").forEach((elemento) => {
    elemento.hidden = !logado;
  });

  const entrar = document.getElementById("entrar-home");
  if (entrar) entrar.hidden = logado;

}

configurarSessaoNaHome();
supabase.auth.onAuthStateChange(() => configurarSessaoNaHome());

function abrirLocalizacao(endereco) {
  const urlCodificada = encodeURIComponent(endereco);
  window.open(
    `https://www.google.com/maps/search/?api=1&query=${urlCodificada}`,
    "_blank",
    "noopener,noreferrer",
  );
}

function criarCardAnuncio(anuncio) {
  const card = document.createElement("article");
  card.className = "card";

  const media = document.createElement("div");
  media.className = "card-media card-media--sem-imagem";

  const legenda = document.createElement("span");
  legenda.className = "legenda-imagem-card";
  legenda.textContent = "Doação";

  const ilustracao = document.createElement("span");
  ilustracao.className = "card-ilustracao";
  ilustracao.setAttribute("aria-hidden", "true");
  ilustracao.textContent = "📦";

  const caminhoImagem = Array.isArray(anuncio.imagens)
    ? anuncio.imagens[0]
    : null;
  if (caminhoImagem) {
    const { data: { publicUrl } } = supabase.storage
      .from("anuncios")
      .getPublicUrl(caminhoImagem);
    const imagem = document.createElement("img");
    imagem.src = publicUrl;
    imagem.alt = `Imagem de ${anuncio.titulo}`;
    imagem.loading = "lazy";
    imagem.addEventListener("error", () => {
      media.classList.add("card-media--sem-imagem");
      media.replaceChildren(legenda, ilustracao);
    }, { once: true });
    media.classList.remove("card-media--sem-imagem");
    media.append(imagem, legenda);
  } else {
    media.append(legenda, ilustracao);
  }

  const corpo = document.createElement("div");
  corpo.className = "card-corpo";

  const detalhes = document.createElement("div");
  const categoria = document.createElement("div");
  categoria.className = "card-categoria";
  categoria.textContent = anuncio.categoria;

  const titulo = document.createElement("h2");
  titulo.className = "card-titulo";
  titulo.textContent = anuncio.titulo;

  const descricao = document.createElement("p");
  descricao.className = "card-descricao";
  descricao.textContent = anuncio.descricao || "Sem descrição.";
  detalhes.append(categoria, titulo, descricao);

  const linkDetalhes = document.createElement("a");
  linkDetalhes.className = "card-ver-detalhes";
  linkDetalhes.href =
    `../detalhe_anuncio/detalhe_anuncio.html?id=${encodeURIComponent(anuncio.id)}`;
  linkDetalhes.textContent = "Ver detalhes";

  const endereco = [anuncio.bairro, anuncio.cidade].filter(Boolean).join(", ");
  const local = document.createElement("button");
  local.className = "card-local";
  local.type = "button";
  local.textContent = endereco || "Localização não informada";
  local.disabled = !endereco;
  if (endereco) {
    local.addEventListener("click", () => abrirLocalizacao(endereco));
  }

  corpo.append(detalhes, linkDetalhes, local);
  card.append(media, corpo);
  return card;
}

function normalizarTexto(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
}

function renderizarAnuncios() {
  if (!gradeAnuncios || !mensagemAnuncios || carregandoAnuncios) return;

  const termosPesquisa = normalizarTexto(pesquisaAnuncios?.value ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const anunciosFiltrados = anunciosCarregados.filter((anuncio) => {
    const textoAnuncio = normalizarTexto(
      `${anuncio.titulo} ${anuncio.categoria}`,
    );
    return termosPesquisa.every((termo) => textoAnuncio.includes(termo));
  });

  gradeAnuncios.replaceChildren(...anunciosFiltrados.map(criarCardAnuncio));
  if (anunciosFiltrados.length) {
    mensagemAnuncios.textContent =
      `${anunciosFiltrados.length} anúncio(s) encontrado(s).`;
  } else if (termosPesquisa.length) {
    mensagemAnuncios.textContent =
      "Nenhum anúncio corresponde à busca por título ou categoria.";
  } else if (categoriaAnunciosAtual) {
    mensagemAnuncios.textContent =
      `Nenhum anúncio encontrado na categoria ${categoriaAnunciosAtual}.`;
  } else {
    mensagemAnuncios.textContent = "Nenhum anúncio disponível no momento.";
  }
}

async function carregarAnuncios(categoriaSelecionada = "") {
  if (!gradeAnuncios || !mensagemAnuncios) return;

  const requisicaoId = ++requisicaoAnunciosAtual;
  categoriaAnunciosAtual = categoriaSelecionada;
  carregandoAnuncios = true;
  const url = new URL(`${API_URL}/anuncios`);
  if (categoriaSelecionada) {
    url.searchParams.set("categoria", categoriaSelecionada);
  }

  if (tituloAnuncios) {
    tituloAnuncios.textContent = categoriaSelecionada
      ? `Anúncios: ${categoriaSelecionada}`
      : "Anúncios disponíveis";
  }
  mensagemAnuncios.textContent = "Carregando anúncios...";
  gradeAnuncios.replaceChildren();

  try {
    const resposta = await fetch(url);
    if (!resposta.ok) {
      throw new Error(`Falha ao carregar anúncios (${resposta.status}).`);
    }

    const anuncios = await resposta.json();
    if (!Array.isArray(anuncios)) {
      throw new Error("A API retornou uma lista de anúncios inválida.");
    }
    if (requisicaoId !== requisicaoAnunciosAtual) return;

    anunciosCarregados = anuncios;
    carregandoAnuncios = false;
    renderizarAnuncios();
  } catch (erro) {
    if (requisicaoId !== requisicaoAnunciosAtual) return;
    carregandoAnuncios = false;
    anunciosCarregados = [];
    mensagemAnuncios.textContent =
      "Não foi possível carregar os anúncios. Tente novamente mais tarde.";
    console.error("Erro ao carregar anúncios:", erro);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const btnCategorias = document.getElementById("btnCategorias");
  const submenuCategorias = document.getElementById("submenuCategorias");
  if (!btnCategorias || !submenuCategorias) return;
  const seta = btnCategorias.querySelector(".seta");

  btnCategorias.addEventListener("click", () => {
    // Alterna a exibição do submenu
    submenuCategorias.classList.toggle("ativo");

    // Rotaciona a seta indicadora
    seta.classList.toggle("rotacionada");
  });

  submenuCategorias.querySelectorAll("[data-categoria]").forEach((link) => {
    link.addEventListener("click", (evento) => {
      evento.preventDefault();
      carregarAnuncios(link.dataset.categoria);
    });
  });

  document.getElementById("limpar-filtro")?.addEventListener("click", () => {
    carregarAnuncios();
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const btnMinhaconta = document.getElementById("btnMinhaconta");
  const submenuMinhaconta = document.getElementById("submenuMinhaconta");
  if (!btnMinhaconta || !submenuMinhaconta) return;
  const setaminhaconta = btnMinhaconta.querySelector(".setaminhaconta");

  btnMinhaconta.addEventListener("click", () => {
    // Alterna a exibição do submenu
    submenuMinhaconta.classList.toggle("ativo");

    // Rotaciona a seta indicadora
    setaminhaconta.classList.toggle("rotacionada");
  });
});

pesquisaAnuncios?.addEventListener("input", renderizarAnuncios);

carregarAnuncios();
