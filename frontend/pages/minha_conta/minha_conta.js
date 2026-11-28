import { supabase } from "../../services/supabase-client.js";
import { exigirLogin } from "../../services/auth-guard.js";
import { chamarApi } from "../../services/api.js";

const formPerfil = document.getElementById("form-perfil");
const mensagemPerfil = document.getElementById("mensagem-perfil");

const campos = [
  "nome",
  "email",
  "telefone",
  "cidade",
  "bairro",
  "sobre"
];

const nomeResumo = document.getElementById("nome-resumo");
const emailResumo = document.getElementById("email-resumo");
const avatar = document.getElementById("avatar");

function atualizarResumo(dados) {
  const nome = dados.nome?.trim() || "Usuário";
  const email = dados.email?.trim() || "E-mail não informado";

  nomeResumo.textContent = nome;
  emailResumo.textContent = email;
  avatar.textContent = nome.charAt(0).toLocaleUpperCase("pt-BR");
}

function obterDadosFormulario() {
  const dados = {};

  campos.forEach((id) => {
    dados[id] = document.getElementById(id).value.trim();
  });

  return dados;
}

function preencherFormulario(dados) {
  campos.forEach((id) => {
    document.getElementById(id).value = dados[id] || "";
  });

  atualizarResumo(dados);
}

async function carregarPerfil() {
  try {
    const perfil = await chamarApi("/me");
    const dadosSalvos = JSON.parse(
      localStorage.getItem("doaFacilPerfil") || "{}"
    );

    preencherFormulario({
      nome: perfil.nome,
      email: perfil.email,
      telefone: perfil.telefone,
      cidade: perfil.cidade,
      bairro: perfil.bairro,
      sobre: perfil.sobre
    });
  } catch (erro) {
    try {
      const dadosSalvos = JSON.parse(
        localStorage.getItem("doaFacilPerfil") || "{}"
      );
      preencherFormulario(dadosSalvos);
    } catch {
      atualizarResumo({});
    }
  }
}

formPerfil.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  const dados = obterDadosFormulario();
  const botaoSalvar = formPerfil.querySelector('button[type="submit"]');
  botaoSalvar.disabled = true;
  mensagemPerfil.textContent = "";

  try {
    localStorage.setItem("doaFacilPerfil", JSON.stringify(dados));

    await chamarApi("/me", {
      method: "PATCH",
      body: JSON.stringify({
        nome: dados.nome,
        telefone: dados.telefone || null,
        cidade: dados.cidade || null,
        bairro: dados.bairro || null,
        sobre: dados.sobre || null
      })
    });

    if (dados.email) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email !== dados.email) {
        const { error } = await supabase.auth.updateUser({
          email: dados.email
        });
        if (error) throw error;
      }
    }

    await chamarApi("/me", {
      method: "PATCH",
      body: JSON.stringify({
        nome: dados.nome,
        telefone: dados.telefone || null,
        cidade: dados.cidade || null,
        bairro: dados.bairro || null,
        sobre: dados.sobre || null
      })
    });

    if (dados.email) {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email !== dados.email) {
        const { error } = await supabase.auth.updateUser({
          email: dados.email
        });
        if (error) throw error;
      }
    }

    atualizarResumo(dados);
    mensagemPerfil.textContent =
      "Dados pessoais atualizados com sucesso.";
  } catch (erro) {
    mensagemPerfil.textContent = `Não foi possível salvar: ${erro.message}`;
  } finally {
    botaoSalvar.disabled = false;
  }
});

formPerfil.addEventListener("reset", () => {
  mensagemPerfil.textContent = "";

  setTimeout(() => {
    atualizarResumo(obterDadosFormulario());
  }, 0);
});

function criarItemConta(titulo, descricao, metadados) {
  const item = document.createElement("article");
  item.className = "item-conta";

  const conteudo = document.createElement("div");
  const tituloElemento = document.createElement("h3");
  tituloElemento.textContent = titulo;
  conteudo.appendChild(tituloElemento);

  if (descricao) {
    const descricaoElemento = document.createElement("p");
    descricaoElemento.textContent = descricao;
    conteudo.appendChild(descricaoElemento);
  }

  const tags = document.createElement("div");
  tags.className = "item-conta-meta";

  metadados.forEach((texto) => {
    const tag = document.createElement("span");
    tag.className = "tag-status";
    tag.textContent = texto;
    tags.appendChild(tag);
  });

  conteudo.appendChild(tags);
  item.appendChild(conteudo);
  return item;
}

function exibirEstadoVazio(container, icone, titulo, texto) {
  container.replaceChildren();

  const estado = document.createElement("div");
  estado.className = "estado-vazio";

  const iconeElemento = document.createElement("span");
  iconeElemento.className = "icone-vazio";
  iconeElemento.textContent = icone;

  const tituloElemento = document.createElement("h3");
  tituloElemento.textContent = titulo;

  const textoElemento = document.createElement("p");
  textoElemento.textContent = texto;

  estado.append(iconeElemento, tituloElemento, textoElemento);
  container.appendChild(estado);
}

async function carregarMeusAnuncios() {
  const container = document.getElementById("lista-meus-anuncios");

  try {
    const anuncios = await chamarApi("/anuncios/meus");
    if (!anuncios.length) {
      exibirEstadoVazio(
        container,
        "📭",
        "Nenhum anúncio para exibir",
        "Quando você publicar uma doação, ela aparecerá aqui."
      );
      return;
    }

    container.replaceChildren();
    anuncios.forEach((anuncio) => {
      const item = criarItemConta(
        anuncio.titulo,
        `${anuncio.categoria} • ${anuncio.quantidade} unidade(s)`,
        [anuncio.status, anuncio.cidade]
      );

      if (["ativo", "reservado"].includes(anuncio.status)) {
        const acoes = document.createElement("div");
        acoes.className = "item-conta-acoes";

        const linkDetalhes = document.createElement("a");
        linkDetalhes.href =
          `../detalhe_anuncio/detalhe_anuncio.html?id=${encodeURIComponent(anuncio.id)}`;
        linkDetalhes.className = "botao-acao-conta botao-editar-anuncio";
        linkDetalhes.textContent = "Ver / editar anúncio";

        const botaoCancelar = document.createElement("button");
        botaoCancelar.type = "button";
        botaoCancelar.className = "botao-acao-conta botao-cancelar";
        botaoCancelar.textContent = "Cancelar anúncio";
        botaoCancelar.addEventListener("click", () => {
          cancelarAnuncio(anuncio.id, anuncio.titulo, botaoCancelar);
        });

        acoes.append(linkDetalhes, botaoCancelar);
        item.appendChild(acoes);
      }

      container.appendChild(item);
    });
  } catch (erro) {
    exibirEstadoVazio(
      container,
      "⚠️",
      "Não foi possível carregar seus anúncios",
      erro.message
    );
  }
}

async function cancelarAnuncio(anuncioId, titulo, botao) {
  if (!window.confirm(`Deseja cancelar o anúncio "${titulo}"?`)) return;

  botao.disabled = true;
  try {
    await chamarApi(`/anuncios/${encodeURIComponent(anuncioId)}`, {
      method: "DELETE"
    });
    await Promise.all([carregarMeusAnuncios(), carregarPedidosRecebidos()]);
  } catch (erro) {
    botao.disabled = false;
    const mensagem = document.createElement("p");
    mensagem.textContent = `Não foi possível cancelar o anúncio: ${erro.message}`;
    botao.parentElement.appendChild(mensagem);
  }
}

async function tratarPedido(interesseId, decisao, botao) {
  botao.disabled = true;
  try {
    await chamarApi(`/interesses/${encodeURIComponent(interesseId)}/${decisao}`, {
      method: "POST"
    });
    await Promise.all([carregarPedidosRecebidos(), carregarMeusAnuncios()]);
  } catch (erro) {
    botao.disabled = false;
    const mensagem = document.createElement("p");
    mensagem.textContent = `Não foi possível ${decisao} o pedido: ${erro.message}`;
    botao.parentElement.parentElement.appendChild(mensagem);
  }
}

async function desfazerAceite(interesseId, titulo, botao) {
  if (!window.confirm(
    `Deseja remover a aceitação de "${titulo}" e reativar o anúncio?`
  )) return;

  botao.disabled = true;
  try {
    await chamarApi(
      `/interesses/${encodeURIComponent(interesseId)}/desfazer-aceite`,
      { method: "POST" }
    );
    await Promise.all([carregarPedidosRecebidos(), carregarMeusAnuncios()]);
  } catch (erro) {
    botao.disabled = false;
    const mensagem = document.createElement("p");
    mensagem.textContent = `Não foi possível reativar o anúncio: ${erro.message}`;
    botao.parentElement.appendChild(mensagem);
  }
}

async function responderPedido(interesseId, resposta, botao) {
  botao.disabled = true;
  try {
    await chamarApi(`/interesses/${encodeURIComponent(interesseId)}/responder`, {
      method: "PATCH",
      body: JSON.stringify({ resposta })
    });
    await carregarPedidosRecebidos();
  } catch (erro) {
    botao.disabled = false;
    const mensagem = document.createElement("p");
    mensagem.textContent = `Não foi possível enviar a resposta: ${erro.message}`;
    botao.parentElement.appendChild(mensagem);
  }
}

async function carregarPedidosRecebidos() {
  const container = document.getElementById("lista-pedidos-recebidos");

  try {
    const pedidos = await chamarApi("/interesses/recebidos");
    if (!pedidos.length) {
      exibirEstadoVazio(
        container,
        "📋",
        "Nenhum pedido para exibir",
        "Os interesses nos seus anúncios aparecerão aqui."
      );
      return;
    }

    container.replaceChildren();
    pedidos.forEach((pedido) => {
      const partesDescricao = [
        `Solicitante: ${pedido.solicitante_nome}`,
        `Solicitação: ${pedido.mensagem || "Sem mensagem."}`
      ];
      if (pedido.resposta) {
        partesDescricao.push(`Sua resposta: ${pedido.resposta}`);
      }

      const item = criarItemConta(
        pedido.anuncio_titulo,
        partesDescricao.join("\n"),
        [pedido.status]
      );

      const controles = document.createElement("div");
      controles.className = "item-conta-controles";

      if (pedido.status === "pendente") {
        const acoes = document.createElement("div");
        acoes.className = "item-conta-acoes";

        const botaoAceitar = document.createElement("button");
        botaoAceitar.type = "button";
        botaoAceitar.className = "botao-acao-conta botao-aceitar";
        botaoAceitar.textContent = "Aceitar";
        botaoAceitar.addEventListener("click", () => {
          tratarPedido(pedido.id, "aceitar", botaoAceitar);
        });

        const botaoRecusar = document.createElement("button");
        botaoRecusar.type = "button";
        botaoRecusar.className = "botao-acao-conta botao-recusar";
        botaoRecusar.textContent = "Recusar";
        botaoRecusar.addEventListener("click", () => {
          tratarPedido(pedido.id, "recusar", botaoRecusar);
        });

        acoes.append(botaoAceitar, botaoRecusar);
        controles.appendChild(acoes);
      } else if (pedido.status === "aceito") {
        const acoes = document.createElement("div");
        acoes.className = "item-conta-acoes";

        const botaoDesfazer = document.createElement("button");
        botaoDesfazer.type = "button";
        botaoDesfazer.className = "botao-acao-conta botao-recusar";
        botaoDesfazer.textContent = "Desfazer aceitação";
        botaoDesfazer.addEventListener("click", () => {
          desfazerAceite(pedido.id, pedido.anuncio_titulo, botaoDesfazer);
        });

        acoes.appendChild(botaoDesfazer);
        controles.appendChild(acoes);
      }

      const formularioResposta = document.createElement("form");
      formularioResposta.className = "form-resposta-pedido";
      const avisoResponsabilidade = document.createElement("p");
      avisoResponsabilidade.className = "aviso-responsabilidade";
      avisoResponsabilidade.textContent =
        "As informações enviadas são de responsabilidade do usuário.";
      const campoResposta = document.createElement("textarea");
      campoResposta.rows = 3;
      campoResposta.maxLength = 500;
      campoResposta.required = true;
      campoResposta.value = pedido.resposta || "";
      campoResposta.placeholder = "Escreva uma resposta ao solicitante.";
      campoResposta.setAttribute("aria-label", "Resposta ao solicitante");

      const botaoResponder = document.createElement("button");
      botaoResponder.type = "submit";
      botaoResponder.className = "botao-acao-conta botao-aceitar";
      botaoResponder.textContent = pedido.resposta ? "Atualizar resposta" : "Enviar resposta";

      formularioResposta.append(avisoResponsabilidade, campoResposta, botaoResponder);
      formularioResposta.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const resposta = campoResposta.value.trim();
        if (resposta) responderPedido(pedido.id, resposta, botaoResponder);
      });

      controles.appendChild(formularioResposta);
      item.appendChild(controles);
      container.appendChild(item);
    });
  } catch (erro) {
    exibirEstadoVazio(
      container,
      "⚠️",
      "Não foi possível carregar os pedidos recebidos",
      erro.message
    );
  }
}

async function carregarMinhasSolicitacoes() {
  const container = document.getElementById("lista-minhas-solicitacoes");

  try {
    const solicitacoes = await chamarApi("/interesses/enviados");
    if (!solicitacoes.length) {
      exibirEstadoVazio(
        container,
        "📋",
        "Nenhuma solicitação para exibir",
        "Suas solicitações aparecerão aqui quando forem registradas."
      );
      return;
    }

    container.replaceChildren();
    solicitacoes.forEach((solicitacao) => {
      const partesDescricao = [
        `Sua mensagem: ${solicitacao.mensagem || "Sem mensagem."}`
      ];
      if (solicitacao.resposta) {
        partesDescricao.push(`Resposta do anunciante: ${solicitacao.resposta}`);
      }

      container.appendChild(
        criarItemConta(
          solicitacao.anuncio_titulo,
          partesDescricao.join("\n"),
          [solicitacao.status]
        )
      );
    });
  } catch (erro) {
    exibirEstadoVazio(
      container,
      "⚠️",
      "Não foi possível carregar suas solicitações",
      erro.message
    );
  }
}

// Menu lateral: destaca a seção selecionada.
const linksMenu = document.querySelectorAll(".item-menu");

linksMenu.forEach((link) => {
  link.addEventListener("click", () => {
    linksMenu.forEach((item) => item.classList.remove("ativo"));
    link.classList.add("ativo");
  });
});

// Destaca a seção correspondente quando a página é rolada.
const secoes = document.querySelectorAll(
  "#perfil, #meus-anuncios, #pedidos-recebidos, #solicitacoes, #seguranca"
);

if ("IntersectionObserver" in window) {
  const observador = new IntersectionObserver(
    (entradas) => {
      const visiveis = entradas
        .filter((entrada) => entrada.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visiveis.length > 0) {
        const idSecao = visiveis[0].target.id;

        linksMenu.forEach((link) => {
          link.classList.toggle(
            "ativo",
            link.getAttribute("href") === `#${idSecao}`
          );
        });
      }
    },
    {
      rootMargin: "-10% 0px -60% 0px",
      threshold: [0, 0.25, 0.5]
    }
  );

  secoes.forEach((secao) => observador.observe(secao));
}

document.getElementById("botao-senha").addEventListener("click", () => {
  window.location.href = "../nova_senha/nova_senha.html";
});

document.getElementById("botao-sair").addEventListener("click", async () => {
  const confirmar = window.confirm("Deseja sair da sua conta?");

  if (confirmar) {
    try {
      // 1. Executa o logout no Supabase (remove o token do local/session storage)
      const { error } = await supabase.auth.signOut();

      if (error) throw error;

      // 2. Limpa os dados do perfil salvos localmente (opcional, dependendo da sua regra de negócio)
      localStorage.removeItem("doaFacilPerfil");

      // 3. Redireciona o usuário para a página de login ou home
      window.alert("Você saiu da sua conta com sucesso!");
      window.location.href = "../home/home.html";
      
    } catch (erro) {
      console.error("Erro ao sair:", erro.message);
      window.alert("Não foi possível encerrar a sessão: " + erro.message);
    }
  }
});

async function inicializarConta() {
  const sessao = await exigirLogin();
  if (!sessao) return;

  await Promise.all([
    carregarPerfil(),
    carregarMeusAnuncios(),
    carregarPedidosRecebidos(),
    carregarMinhasSolicitacoes()
  ]);
}

inicializarConta();
