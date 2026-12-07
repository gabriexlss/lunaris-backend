import argon2 from "argon2"
import { eq, getTableColumns, or } from "drizzle-orm"
import { db } from "../../db/index.js"
import { type Usuario, usuariosTable } from "../../db/schema.js"
import { extrairErro } from "../../utils/extrairErros.js"

// tipos
interface criarUsuarioProps {
    username: string
    nome: string
    senha: string
    email: string
}
interface obterUsuarioProps {
    usuario?: string
    username?: string
}
export const serviceUsuario = {
    criarUsuario: async ({ username, nome, senha, email }: criarUsuarioProps) => {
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
    // obtem os usuarios pelo usuario (id) ou username ou obtem todos
    obterUsuario: async ({
        usuario,
        username,
    }: obterUsuarioProps): Promise<Omit<Usuario, "senha" | "id">[] | undefined> => {
        // seleciono quais as colunas eu quero
        const { senha, id, ...colunasDesejadas } = getTableColumns(usuariosTable)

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

        // se nao vier nada, retorna undefined
        if (usuarios.length === 0) {
            return undefined
        }

        // retorna os dados
        return usuarios
    },
}
