const formulario = document.getElementById('cadastro-form');

if (window.lucide) {
    window.lucide.createIcons();
}

function exibirMensagem (texto) {
    window.alert(texto);
}

function formatarErroCadastro(detalhe) {
    if (typeof detalhe === 'string') {
        return detalhe;
    }

    if (Array.isArray(detalhe)) {
        return detalhe.map((erro) => {
            if (typeof erro === 'string') {
                return erro;
            }

            if (!erro || typeof erro !== 'object') {
                return 'Dados inválidos';
            }

            const campo = Array.isArray(erro.loc)
                ? erro.loc.filter((parte) => parte !== 'body').join('.')
                : '';
            const mensagem = erro.msg || erro.message;

            if (typeof mensagem !== 'string') {
                return 'Dados inválidos';
            }

            return campo ? `${campo}: ${mensagem}` : mensagem;
        }).join('; ');
    }

    if (detalhe && typeof detalhe === 'object') {
        const mensagem = [
            detalhe.message,
            detalhe.mensagem,
            detalhe.error_description
        ].find((valor) => typeof valor === 'string');

        return mensagem || 'O servidor retornou um erro inesperado.';
    }

    return 'Não foi possível realizar o cadastro.';
}

formulario.addEventListener('submit', async function(evento) {
    evento.preventDefault();

    if (!document.getElementById('aceite-termo').checked) {
        exibirMensagem('É necessário ler e aceitar o Termo de Responsabilidade para realizar o cadastro.');
        return;
    }

    try {
        const dadosUsuario = {
            nome: document.getElementById('nome-completo').value,
            telefone: document.getElementById('telefone').value,
            data_nascimento: document.getElementById('data-nascimento').value,
            email: document.getElementById('email').value,
            senha: document.getElementById('nova-senha').value
        }

        const resposta = await fetch('https://projeto-extensao-i.onrender.com/usuarios/cadastro', {
            method: 'POST',
            headers: {
                'Content-type': 'application/json'
            },
            body: JSON.stringify(dadosUsuario)
        });

        if (resposta.ok) {
            exibirMensagem("Cadastro realizado com sucesso!");
            formulario.reset();
            window.location.href = '../login/login.html';
        } else {
            const dadosErro = await resposta.json().catch(() => null);
            exibirMensagem(`Atenção: ${formatarErroCadastro(dadosErro?.detail ?? dadosErro?.message)}`);
        }

    } catch (erro) {
        exibirMensagem("Erro de conexão. Tente novamente mais tarde.")
        console.error(`Erro crítico: ${erro}`)

    }
});