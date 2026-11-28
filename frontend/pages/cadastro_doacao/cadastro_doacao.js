import { chamarApi } from "../../services/api.js";
import { supabase } from "../../services/supabase-client.js";
import "../../services/notificacoes.js";

const imagensInput = document.getElementById('imagens');
const previewContainer = document.getElementById('preview-container');
const formulario = document.getElementById('form-doacao');
const mensagem = document.getElementById('mensagem-doacao');
let arquivosSelecionados = [];

if (window.lucide) {
  window.lucide.createIcons();
}

async function configurarSessaoNoCabecalho() {
  const { data: { session } } = await supabase.auth.getSession();
  const logado = Boolean(session);

  document.querySelectorAll('.apenas-logado').forEach((elemento) => {
    elemento.hidden = !logado;
  });

  const entrar = document.getElementById('entrar-home');
  if (entrar) entrar.hidden = logado;
}

configurarSessaoNoCabecalho();
supabase.auth.onAuthStateChange(() => configurarSessaoNoCabecalho());

imagensInput.addEventListener('change', (e) => {
  const arquivos = Array.from(e.target.files);

  const invalidos = arquivos.filter(arquivo =>
    arquivo.size > 5 * 1024 * 1024 || !arquivo.type.startsWith('image/')
  );
  const validos = arquivos.filter(arquivo => {
    const tamanhoOk = arquivo.size <= 5 * 1024 * 1024;
    const tipoOk = arquivo.type.startsWith('image/');
    return tamanhoOk && tipoOk;
  });

  arquivosSelecionados = validos;
  mensagem.textContent = invalidos.length
    ? 'Algumas imagens foram ignoradas. Selecione arquivos de imagem de até 5 MB.'
    : '';
  renderPreview();
});

function renderPreview() {
  previewContainer.innerHTML = '';

  arquivosSelecionados.forEach((arquivo, index) => {
    const url = URL.createObjectURL(arquivo);
    const div = document.createElement('div');
    div.className = 'preview-item';

    const imagem = document.createElement('img');
    imagem.src = url;
    imagem.alt = `Prévia de ${arquivo.name}`;

    const botaoRemover = document.createElement('button');
    botaoRemover.type = 'button';
    botaoRemover.textContent = 'Remover';
    botaoRemover.addEventListener('click', () => {
      URL.revokeObjectURL(url);
      arquivosSelecionados.splice(index, 1);
      renderPreview();
    });

    div.append(imagem, botaoRemover);
    previewContainer.appendChild(div);
  });
}

formulario.addEventListener('submit', async (e) => {
  e.preventDefault();
  mensagem.textContent = arquivosSelecionados.length
    ? 'Publicando anúncio e enviando imagens...'
    : 'Publicando anúncio...';
  const botaoPublicar = formulario.querySelector('button[type="submit"]');
  botaoPublicar.disabled = true;
  let anuncioIdCriado = null;
  const caminhosImagens = [];

  const dados = {
    titulo: document.getElementById('titulo').value.trim(),
    descricao: document.getElementById('descricao').value.trim() || null,
    cidade: document.getElementById('cidade').value.trim(),
    bairro: document.getElementById('bairro').value.trim() || null,
    categoria: document.getElementById('categoria').value.trim(),
    estado_conservacao: document.getElementById('estado-conservacao').value,
    quantidade: Number(document.getElementById('quantidade').value)
  };

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Faça login novamente para publicar o anúncio.');

    const anuncioCriado = await chamarApi('/anuncios', {
      method: 'POST',
      body: JSON.stringify(dados)
    });
    anuncioIdCriado = anuncioCriado.id;

    for (const [indice, arquivo] of arquivosSelecionados.entries()) {
      const extensao = arquivo.name.split('.').pop().toLowerCase()
        .replace(/[^a-z0-9]/g, '') || 'img';
      const nomeUnico = globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : `${Date.now()}-${indice}-${Math.random().toString(36).slice(2)}`;
      const caminho = `${session.user.id}/${anuncioIdCriado}/${nomeUnico}.${extensao}`;
      const { error } = await supabase.storage
        .from('anuncios')
        .upload(caminho, arquivo, {
          cacheControl: '3600',
          contentType: arquivo.type,
          upsert: false
        });
      if (error) throw error;
      caminhosImagens.push(caminho);
    }

    if (caminhosImagens.length) {
      await chamarApi(`/anuncios/${encodeURIComponent(anuncioIdCriado)}`, {
        method: 'PATCH',
        body: JSON.stringify({ imagens: caminhosImagens })
      });
    }

    mensagem.textContent = 'Doação publicada com sucesso!';
    formulario.reset();
    arquivosSelecionados = [];
    renderPreview();
    window.location.href = "../home/home.html"
  } catch (erro) {
    const falhasLimpeza = [];
    if (anuncioIdCriado) {
      if (caminhosImagens.length) {
        try {
          const { error } = await supabase.storage
            .from('anuncios')
            .remove(caminhosImagens);
          if (error) falhasLimpeza.push(error.message);
        } catch (erroLimpeza) {
          falhasLimpeza.push(erroLimpeza.message);
        }
      }

      try {
        await chamarApi(`/anuncios/${encodeURIComponent(anuncioIdCriado)}`, {
          method: 'DELETE'
        });
      } catch (erroCancelamento) {
        falhasLimpeza.push(erroCancelamento.message);
      }
    }

    mensagem.textContent = anuncioIdCriado
      ? `Não foi possível concluir a publicação e o anúncio foi cancelado: ${erro.message}`
      : erro.message;
    if (falhasLimpeza.length) {
      mensagem.textContent += ` A limpeza automática também falhou: ${falhasLimpeza.join('; ')}`;
    }
    botaoPublicar.disabled = false;
  }
});