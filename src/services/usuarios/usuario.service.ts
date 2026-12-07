import argon2 from "argon2"
import { db } from "../../db/index.js"
import { usuariosTable } from "../../db/schema.js"
import { extrairErro } from "../../utils/extrairErros.js"

// tipos
interface criarUsuarioProps {
    username: string
    nome: string
    senha: string
    email: string
}
export const serviceUsuario = {
    criarUsuario: async ({
        username,
        nome,
        senha,
        email,
    }: criarUsuarioProps) => {
        // criando o hash da senha
        const senhaHash = await argon2.hash(senha)

        // criando o usuario
        try {
            const [usuario] = await db
                .insert(usuariosTable)
                .values({ nome, email, username, senha: senhaHash })
                .returning()

            return usuario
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
    },
}
