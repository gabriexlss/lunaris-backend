import argon2 from "argon2"
import { and, desc, eq, gt, isNotNull, isNull, lt, or, sql } from "drizzle-orm"
import { jwtVerify, SignJWT } from "jose"
import { db } from "../../db/index.js"
import { dispositivosTable, usuariosTable } from "../../db/schema.js"
import { env } from "../../env.js"

// tipos
interface logarUsuarioProps {
    login: string
    senha: string
    ip: string
    agente: string
}
interface efetivarLoginProps {
    id: string
    ip: string
    agente: string
}
interface desefetivarLoginProps {
    dispositivo?: string | undefined
    usuario: string
}
interface validarJWTProps {
    token: string
}
interface validarDispositivoProps {
    dispositivo: string
    usuario: string
}
interface obterDispositivosProps {
    revogados: boolean
    dispositivoAtual?: string
    usuario: string
}
export const serviceAutenticacao = {
    logarUsuarioCredencial: async ({ login, senha, ip, agente }: logarUsuarioProps) => {
        // tentando achar o usuario pelo login com base no email
        const [usuario] = await db
            .select({ id: usuariosTable.id, senha: usuariosTable.senha })
            .from(usuariosTable)
            .where(or(eq(usuariosTable.email, login), eq(usuariosTable.username, login)))

        // se entrar nesse if, não achou nem pelo email nem pelo username, então retorna undefined
        if (!usuario) {
            return undefined
        }

        // verifica se a senha é valida, e se não for, retorna
        if (!(await argon2.verify(usuario.senha, senha))) {
            return undefined
        }
        // chamando o service pra efetivar login
        const token = serviceAutenticacao.efetivarLogin({
            id: usuario.id,
            ip,
            agente,
        })

        return token
    },
    // efetiva o login do usuario, registrando seu dispositivo e criando seu token
    efetivarLogin: async ({ id, ip, agente }: efetivarLoginProps) => {
        // tratando o agente
        const Dispositivos = ["Bot", "iPhone", "iPad", "Android", "Postman","ChromeOS", "Windows", "macOS", "Linux"] as const

        const agenteTratado = Dispositivos.find((so) => agente.includes(so)) ?? "Desconhecido"

        // inserindo na tabela de dispositivos q meio que serve como sessões.
        const [sessao] = await db
            .insert(dispositivosTable)
            .values({ usuario_id: id, ip, agente: agenteTratado })
            .returning({ dispositivo_id: dispositivosTable.id })

        if (!sessao) {
            throw new Error("CREATE_DEVICE_ERROR")
        }

        const token = await new SignJWT({
            usuario: id,
            dispositivo: sessao.dispositivo_id,
        })
            .setProtectedHeader({ alg: "HS256" })
            .setIssuedAt()
            .setExpirationTime("30d")
            .sign(env.JWT_SECRET)

        return token
    },
    // remove o login do usuario
    desefetivarLogin: async ({ dispositivo, usuario }: desefetivarLoginProps) => {
        // atualiza o dispositivo com a data atual no revogado, se não especificar dispostivo, revoga todos do usuario
        const dispositivos = await db
            .update(dispositivosTable)
            .set({ revogado_em: new Date() })
            .where(
                and(
                    eq(dispositivosTable.usuario_id, usuario),
                    dispositivo ? eq(dispositivosTable.id, dispositivo) : undefined,
                    isNull(dispositivosTable.revogado_em)
                )
            )
            .returning()
        if(dispositivos.length === 0){
            throw new Error("NO_DEVICES_EXCLUDED")
        }
        return
    },
    // recebe um token jwt e devolve os dados dele
    validarJWT: async ({ token }: validarJWTProps) => {
        // criando as interfaces necessarias
        interface JWT {
            usuario: string
            dispositivo: string
        }
        let JWT: JWT

        // valida, se JWT for válido, salva o valor em JWT, se não for, retorna undefined
        try {
            const { payload } = await jwtVerify(token, env.JWT_SECRET, {
                algorithms: ["HS256"],
            })
            const { usuario, dispositivo } = payload
            if (typeof usuario === "string" && typeof dispositivo === "string") {
                JWT = {
                    usuario: usuario,
                    dispositivo: dispositivo,
                }
            } else {
                return undefined
            }
        } catch {
            return undefined
        }
        const { dispositivo, usuario } = JWT

        const valido = await serviceAutenticacao.validarDispositivo({
            dispositivo,
            usuario,
        })

        if (!valido) {
            return undefined
        }
        return JWT
    },
    validarDispositivo: async ({ dispositivo, usuario }: validarDispositivoProps) => {
        // faz o update da ultima atualização na tabela e de brinde ja verifica se o registro existe
        const valido = await db
            .update(dispositivosTable)
            .set({ utilizado_em: new Date() })
            .where(
                and(
                    eq(dispositivosTable.id, dispositivo),
                    eq(dispositivosTable.usuario_id, usuario),
                    isNull(dispositivosTable.revogado_em),
                    gt(sql`${dispositivosTable.criado_em} + INTERVAL '30 days'`, new Date())
                )
            )

        if (!valido.rowCount) {
            return false
        }
        return true
    },
    // obtem os usuarios pelo usuario (id) ou username ou obtem todos
    obterDispositivos: async ({ revogados = false, dispositivoAtual, usuario }: obterDispositivosProps) => {
        // pega os dados do dispositivo do banco
        const dispositivos = await db
            .select()
            .from(dispositivosTable)
            .where(
                and(
                    revogados
                        ? or(
                              isNotNull(dispositivosTable.revogado_em),
                              lt(sql`${dispositivosTable.criado_em} + INTERVAL '30 days'`, sql`NOW()`)
                          )
                        : isNull(dispositivosTable.revogado_em),
                    eq(dispositivosTable.usuario_id, usuario),
                    revogados ? undefined : gt(sql`${dispositivosTable.criado_em} + INTERVAL '30 days'`, sql`NOW()`)
                )
            )
            .orderBy(desc(dispositivosTable.utilizado_em))

        // se nao vier nada, retorna undefined
        if (dispositivos.length === 0) {
            return undefined
        }

        const dispositivosFormatados = dispositivos.map(({ usuario_id: _, ...disp }) => ({
            ...disp,
            atual: disp.id === dispositivoAtual,
        }))

        // retorna os dados
        return dispositivosFormatados
    },
}
