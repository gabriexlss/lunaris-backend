import argon2 from "argon2"
import { eq, getTableColumns, or } from "drizzle-orm"
import { db } from "../../db/index.js"
import { type Usuario, usuariosTable } from "../../db/schema.js"
import { extrairErro } from "../../utils/extrairErros.js"
import { serviceAutenticacao } from "./autenticacao.service.js";

// tipos
interface criarUsuarioProps {
    username: string
    nome: string
    senha: string
    email: string
    ip: string
    agente: string
}
interface obterUsuarioProps {
    usuario?: string
    username?: string
    withPassword?: boolean
}
// tipos
interface editarUsuarioProps {
    username?: string | undefined
    nome?: string | undefined
    senha?: string | undefined
    email?: string | undefined
    senhaAtual?: string | undefined
    usuario: string
}
interface deletarUsuarioProps {
    senha: string
    usuario: string
}
export const serviceUsuario = {
    criarUsuario: async ({ username, nome, senha, email, ip, agente }: criarUsuarioProps) => {
        // criando o hash da senha
        const senhaHash = await argon2.hash(senha)

        // criando o usuario
        let usuario: Usuario | undefined
        try {
            [usuario] = await db
                .insert(usuariosTable)
                .values({ nome, email, username, senha: senhaHash })
                .returning()
        } catch (erro) {
            const { constraint } = extrairErro.pg(erro)
            switch (constraint) {
                case "usuarios_email_key":
                    throw new Error("EMAIL_UNIQUE")
                case "usuarios_username_key":
                    throw new Error("USERNAME_UNIQUE")
                default:
                    throw new Error("UNKNOWN")
            }
        }
        if(!usuario){
            throw new Error ("USER_NOT_CREATED")
        }
        // efetivo o login
        const token = await serviceAutenticacao.efetivarLogin({
            id: usuario.id,
            ip,
            agente
        })
        // retorna o usuario
        return {
            usuario,
            token
        }
    },
    // obtem os usuarios pelo usuario (id) ou username ou obtem todos
    obterUsuario: async ({
        usuario,
        username,
        withPassword = false
    }: obterUsuarioProps) => {
        // seleciono quais as colunas eu quero
        const { id, ...colunasDesejadas } = getTableColumns(usuariosTable)

        // pega os dados do usuario do banco
        const usuarios = await db
            .select(colunasDesejadas)
            .from(usuariosTable)
            .where(
                or(
                    usuario ? eq(usuariosTable.id, usuario) : undefined,
                    username ? eq(usuariosTable.username, username) : undefined
                )
            )
        const usuariosTratados = usuarios.map((u) => ({
            ...u,
            senha: withPassword ? u.senha : undefined
        }))

        // se nao vier nada, retorna undefined
        if (usuarios.length === 0) {
            return undefined
        }

        // retorna os dados
        return usuariosTratados
    },
    editarUsuario: async ({ nome, username, senha, senhaAtual, email, usuario }: editarUsuarioProps) => {
        // pequena validação pra ver se tem algo pra editar
        if(!nome && !username && !senha && !email){
            throw new Error("NO_FIELDS_SUBMITTED")
        }

        // se o usuario tentar mudar a senha, verifico se mandou a senha atual e se ela é valida, além de ja fazer o hash
        let senhaHash: string | undefined = undefined
        if(senha){
            if(!senhaAtual){
                throw new Error("CURRENT_PASSWORD_NOT_SENT")
            }
            const [dadosUsuario] = await serviceUsuario.obterUsuario({ usuario, withPassword: true }) ?? []

            if(!dadosUsuario || !dadosUsuario.senha){
                throw new Error("USER_NOT_FOUND")
            }
            if(!await argon2.verify(dadosUsuario.senha, senhaAtual)){
                throw new Error("PASSWORDS_NOT_MATCH")
            }
            // se chegou até aq, tá tudo certo
            senhaHash = await argon2.hash(senha)
        }

        // edito os dados do usuario
        let update: Usuario | undefined
        try {
            [update] = await db.update(usuariosTable).set({
            nome: nome ? nome : undefined,
            username: username ? username : undefined,
            senha: senhaHash ? senhaHash : undefined,
            email: email ? email : undefined
        }).where(
            eq(usuariosTable.id, usuario)
        ).returning()
        } catch (erro) {
            const { constraint } = extrairErro.pg(erro)
            switch (constraint) {
                case "usuarios_email_key":
                    throw new Error("EMAIL_UNIQUE")
                case "usuarios_username_key":
                    throw new Error("USERNAME_UNIQUE")
                default:
                    throw new Error("UNKNOWN")
            }
        }
        
        if(!update){
            throw new Error("USER_NOT_UPDATED")
        }

        // se a senha tiver sido trocada, desconecta todos os dispositivos
        if(senhaHash){
            await serviceAutenticacao.desefetivarLogin({ usuario })
        }

        // retorno
        return update
    },
    excluirUsuario: async ({ senha, usuario }: deletarUsuarioProps) => {
        // pega o usuario atual
        const [usuarioAtual] = await serviceUsuario.obterUsuario({ usuario, withPassword: true }) ?? []

        // se nao tiver vindo nem usuario nem senha tem algo de mt errado, ai manda um erro vazio msm
        if(!usuarioAtual || !usuarioAtual.senha){
            throw new Error()
        }

        // valida se a senha ta certa
        if(!await argon2.verify(usuarioAtual.senha, senha)){
            throw new Error("PASSWORDS_NOT_MATCH")
        }

        // deleta o usuario de forma irreversivel, alias, por isso pedi a senha, pra nao fazer cagada
        await db.delete(usuariosTable).where(
            eq(usuariosTable.id, usuario)
        )

        return
    }
}
