import { supabase } from "../../services/supabase-client.js";
import { traduzirErroAuth } from "../../services/auth-ui.js";

const campoEmail = document.getElementById("email-usuario");
const botaoRecuperar = document.getElementById("botao-recuperar");
const formulario = document.getElementById("recupera-senha-form");
const respostaTela = document.getElementById("mensagem-resposta");

campoEmail.addEventListener("input", () => {
  botaoRecuperar.disabled =
    campoEmail.value.trim() === "" || !campoEmail.checkValidity();
});

formulario.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const email = campoEmail.value.trim();
  botaoRecuperar.disabled = true;
  respostaTela.textContent = "";
  respostaTela.className = "";

  try {
    const redirectTo = new URL(
      "../nova_senha/nova_senha.html",
      window.location.href
    ).href;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo,
    });
    if (error) throw error;

    respostaTela.textContent =
      "Se houver uma conta associada a este e-mail, você receberá um link para redefinir a senha.";
    respostaTela.classList.add("sucesso");
  } catch (erro) {
    respostaTela.textContent =
      `Não foi possível solicitar a recuperação: ${traduzirErroAuth(erro)}`;
    respostaTela.classList.add("erro");
  } finally {
    botaoRecuperar.disabled = !campoEmail.checkValidity();
  }
});
