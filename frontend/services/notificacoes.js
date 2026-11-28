import { supabase } from "./supabase-client.js";
import { chamarApi } from "./api.js";

const botaoNotificacoes = document.getElementById("notificacoes-home");

if (botaoNotificacoes) {
  const badge = botaoNotificacoes.querySelector(".badge-notificacao");
  const painel = document.createElement("section");
  painel.className = "painel-notificacoes";
  painel.id = "painel-notificacoes";
  painel.setAttribute("aria-label", "Notificações recebidas");
  painel.hidden = true;

  const cabecalho = document.createElement("div");
  cabecalho.className = "cabecalho-notificacoes";
  const titulo = document.createElement("h2");
  titulo.textContent = "Notificações";

  const marcarTodas = document.createElement("button");
  marcarTodas.type = "button";
  marcarTodas.className = "marcar-notificacoes-lidas";
  marcarTodas.textContent = "Marcar todas como lidas";

  const lista = document.createElement("ul");
  lista.className = "lista-notificacoes";
  const estado = document.createElement("p");
  estado.className = "estado-notificacoes";
  estado.setAttribute("role", "status");
  cabecalho.append(titulo, marcarTodas);
  painel.append(cabecalho, estado, lista);
  botaoNotificacoes.parentElement.appendChild(painel);
  botaoNotificacoes.setAttribute("aria-controls", painel.id);
  botaoNotificacoes.setAttribute("aria-expanded", "false");

  let usuarioId = null;
  let notificacoes = [];
  let lidas = new Set();
  let carregando = false;
  let recarregarDepois = false;

  function chaveArmazenamento() {
    return `doaFacilNotificacoesLidas:${usuarioId}`;
  }

  function carregarLidas() {
    try {
      const salvas = JSON.parse(localStorage.getItem(chaveArmazenamento()) || "[]");
      lidas = new Set(Array.isArray(salvas) ? salvas : []);
    } catch (erro) {
      console.warn("Não foi possível ler o estado das notificações:", erro);
      lidas = new Set();
    }
  }

  function salvarLidas() {
    try {
      localStorage.setItem(chaveArmazenamento(), JSON.stringify([...lidas]));
    } catch (erro) {
      console.error("Não foi possível salvar as notificações visualizadas:", erro);
    }
  }

  function hashTexto(texto) {
    let hash = 2166136261;
    for (let indice = 0; indice < texto.length; indice += 1) {
      hash ^= texto.charCodeAt(indice);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
  }

  function atualizarContador() {
    const naoLidas = notificacoes.filter((notificacao) =>
      !lidas.has(notificacao.chave)
    ).length;
    badge.hidden = naoLidas === 0;
    badge.textContent = naoLidas > 99 ? "99+" : String(naoLidas);
    botaoNotificacoes.setAttribute(
      "aria-label",
      naoLidas ? `Notificações, ${naoLidas} não lidas` : "Notificações"
    );
    marcarTodas.hidden = naoLidas === 0;
  }

  function marcarComoLida(chave) {
    lidas.add(chave);
    salvarLidas();
    atualizarContador();
  }

  function renderizarNotificacoes() {
    lista.replaceChildren();
    estado.textContent = "";

    if (!notificacoes.length) {
      estado.textContent = "Você não recebeu solicitações ou respostas.";
      atualizarContador();
      return;
    }

    const recentes = [...notificacoes]
      .sort((a, b) => Date.parse(b.criadoEm || "") - Date.parse(a.criadoEm || ""))
      .slice(0, 20);

    recentes.forEach((notificacao) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.className = "item-notificacao";
      if (!lidas.has(notificacao.chave)) {
        link.classList.add("nao-lida");
      }
      link.href = notificacao.destino;
      link.textContent = notificacao.texto;
      link.addEventListener("click", () => marcarComoLida(notificacao.chave));
      item.appendChild(link);
      lista.appendChild(item);
    });

    atualizarContador();
  }

  async function carregarNotificacoes() {
    if (!usuarioId) return;
    if (carregando) {
      recarregarDepois = true;
      return;
    }

    carregando = true;
    const usuarioSolicitante = usuarioId;
    estado.textContent = "Carregando notificações...";

    try {
      const [pedidos, solicitacoes] = await Promise.all([
        chamarApi("/interesses/recebidos"),
        chamarApi("/interesses/enviados"),
      ]);

      if (usuarioSolicitante !== usuarioId) return;

      notificacoes = [
        ...pedidos.map((pedido) => ({
          chave: `pedido:${pedido.id}`,
          texto: `${pedido.solicitante_nome} enviou uma solicitação para "${pedido.anuncio_titulo}".`,
          destino: "../minha_conta/minha_conta.html#pedidos-recebidos",
          criadoEm: pedido.criado_em,
        })),
        ...solicitacoes
          .filter((solicitacao) => solicitacao.resposta)
          .map((solicitacao) => ({
            chave: `resposta:${solicitacao.id}:${hashTexto(solicitacao.resposta)}`,
            texto: `Você recebeu uma resposta sobre "${solicitacao.anuncio_titulo}".`,
            destino: "../minha_conta/minha_conta.html#solicitacoes",
            criadoEm: solicitacao.criado_em,
          })),
      ];
      renderizarNotificacoes();
    } catch (erro) {
      if (usuarioSolicitante === usuarioId) {
        estado.textContent = `Não foi possível carregar as notificações: ${erro.message}`;
        lista.replaceChildren();
      }
    } finally {
      carregando = false;
      if (recarregarDepois && usuarioId) {
        recarregarDepois = false;
        carregarNotificacoes();
      }
    }
  }

  function definirPainelAberto(aberto) {
    painel.hidden = !aberto;
    botaoNotificacoes.setAttribute("aria-expanded", String(aberto));
    if (aberto) carregarNotificacoes();
  }

  botaoNotificacoes.addEventListener("click", () => {
    definirPainelAberto(painel.hidden);
  });

  marcarTodas.addEventListener("click", () => {
    notificacoes.forEach((notificacao) => lidas.add(notificacao.chave));
    salvarLidas();
    renderizarNotificacoes();
  });

  document.addEventListener("click", (evento) => {
    if (
      !painel.hidden &&
      !painel.contains(evento.target) &&
      !botaoNotificacoes.contains(evento.target)
    ) {
      definirPainelAberto(false);
    }
  });

  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && !painel.hidden) {
      definirPainelAberto(false);
      botaoNotificacoes.focus();
    }
  });

  async function configurarSessao(session) {
    const novoUsuarioId = session?.user?.id || null;
    if (novoUsuarioId === usuarioId) return;

    usuarioId = novoUsuarioId;
    notificacoes = [];
    lidas = new Set();
    recarregarDepois = false;
    renderizarNotificacoes();
    if (usuarioId) {
      carregarLidas();
      await carregarNotificacoes();
    } else {
      renderizarNotificacoes();
    }
  }

  supabase.auth.getSession()
    .then(({ data: { session } }) => configurarSessao(session))
    .catch((erro) => {
      console.error("Não foi possível obter a sessão para notificações:", erro);
    });
  supabase.auth.onAuthStateChange((_evento, session) => {
    configurarSessao(session);
  });

  window.addEventListener("focus", carregarNotificacoes);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) carregarNotificacoes();
  });
  window.setInterval(() => {
    if (!document.hidden) carregarNotificacoes();
  }, 60000);
}
