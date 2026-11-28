import { supabase } from "../../services/supabase-client.js";
import { exigirLogin } from "../../services/auth-guard.js";
import { avaliarSenha } from "../../utils/validar_senha.js";

const formulario = document.getElementById("atualiza-senha-form");
const botaoSalvar = document.getElementById("botao-salvar");
const botaoCancelar = document.getElementById("botao-cancelar");
const mensagem = document.getElementById("mensagem-atualiza-senha");

if (window.lucide) {
  window.lucide.createIcons();
}

exigirLogin().catch((erro) => {
  mensagem.textContent = `Não foi possível verificar sua sessão: ${erro.message}`;
  mensagem.classList.add("erro");
});

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  mensagem.textContent = "";
  mensagem.className = "mensagem-atualiza-senha";

  const novaSenha = document.getElementById("nova-senha").value;
  const confirmacao = document.getElementById("confirma-senha").value;
  const senhaValida = Object.values(avaliarSenha(novaSenha)).every(Boolean);

  if (!senhaValida) {
    mensagem.textContent =
      "A senha deve atender a todos os critérios de segurança exibidos.";
    mensagem.classList.add("erro");
    return;
  }
  if (novaSenha !== confirmacao) {
    mensagem.textContent = "As senhas informadas não coincidem.";
    mensagem.classList.add("erro");
    return;
  }

  botaoSalvar.disabled = true;
  try {
    const sessao = await exigirLogin();
    if (!sessao) return;

    const { error } = await supabase.auth.updateUser({
      password: novaSenha,
    });
    if (error) throw error;

    formulario.reset();
    mensagem.textContent = "Sua senha foi alterada com sucesso.";
    mensagem.classList.add("sucesso");
  } catch (erro) {
    mensagem.textContent = `Não foi possível alterar a senha: ${erro.message}`;
    mensagem.classList.add("erro");
    botaoSalvar.disabled = false;
  }
});

botaoCancelar.addEventListener("click", () => {
  window.location.href = "../minha_conta/minha_conta.html";
});
