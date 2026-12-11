import type { Request, Response } from "express"
import { z } from "zod"
import { logarUsuarioSchema } from "../../db/schema.js"
import { env } from "../../env.js"
import { serviceAutenticacao } from "../../services/usuarios/autenticacao.service.js"
import { extrairErro } from "../../utils/extrairErros.js";

// controller da autenticacao
export const controllerAutenticacao = {
    // controller pra logar o usuario
    logarUsuario: async (req: Request, res: Response) => {
        // recebendo os dados
        const dadosBrutos = logarUsuarioSchema.safeParse(req.body)

        // tratando dados
        if (!dadosBrutos.success) {
            return res.status(400).json({
                msg: "Dados Inválidos para realizar login.",
                "msg-code": 2,
                erro: z.prettifyError(dadosBrutos.error),
            })
        }
        // desestruturação
        const { login, senha } = dadosBrutos.data
        const agente = req.headers["user-agent"] ?? "Desconhecido"
        const ip = req.ip ?? "0.0.0.0"

        // chamando o service
        try {
            const token = await serviceAutenticacao.logarUsuarioCredencial({
                login,
                senha,
                agente,
                ip,
            })

            // se não tiver token, manda embora
            if (!token) {
                return res.status(401).json({
                    msg: "Login ou senha inválidos",
                    "msg-code": 5,
                })
            }
            // retorna com o cookie
            return res
                .status(200)
                .cookie("sessao_token", token, {
                    httpOnly: true,
                    secure: env.NODE_ENV === "production",
                    sameSite: "lax",
                    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 dias
                    path: "/",
                })
                .json({
                    msg: "Login Realizado com Sucesso.",
                    "msg-code": 0,
                })
        } catch (erro) {
            console.error("Erro no endpoint de cadastrar usuario, erro: ", erro)
            return res.status(500).json({
                msg: "Erro Interno no Servidor.",
                "msg-code": 1,
            })
        }
    },
    deslogarUsuario: async (req: Request, res: Response) => {
        // criação do schema
        const deslogarUsuarioSchema = z.object({
            todos: z.preprocess((t) => {
                if(typeof t === "boolean"){
                    return t
                } else if (typeof t === "string"){
                    const normalizado = t.trim().toLowerCase()

                    switch(normalizado){
                        case "true":
                            return true
                        case "false":
                            return false
                        default:
                            return undefined
                    }
                } else {
                    return undefined
                }
            },
            z.boolean("'todos' deve ser um valor booleano").default(false)
        ),
        dispositivo: z.string("Dispositivo deve ser um string.").min(1, "dispositivo não pode ser vazio").max(255, "dispositivo não pode passar de 255 caracteres").trim().optional()
        })

        const dadosBrutos = deslogarUsuarioSchema.safeParse(req.query)

        if (!dadosBrutos.success) {
            return res.status(400).json({
                msg: "Query Inválida para desefetivar login dos dispositivo(s).",
                "msg-code": 2,
                erro: z.prettifyError(dadosBrutos.error),
            })
        }
        let dispositivo: string
        const { todos, dispositivo: dispositivoAtual } = dadosBrutos.data

        if(dispositivoAtual){
            dispositivo = dispositivoAtual
        } else {
            dispositivo = req.dispositivo
        }
        const usuario = req.usuario

        try {
            // chamando service
            await serviceAutenticacao.desefetivarLogin({
                usuario,
                dispositivo: todos ? undefined : dispositivo
            })
        } catch (erro) {
            const { message } = extrairErro.erro(erro)

            switch(message){
                case "NO_DEVICES_EXCLUDED":
                    return res.status(404).json({
                        msg: "Nenhum dispositivo encontrado pra revogar.",
                        "msg-code": 9
                    })                    
            }
            console.error("Erro no endpoint de deslogar usuario, erro: ", erro)
            return res.status(500).json({
                msg: "Erro Interno no Servidor.",
                "msg-code": 1,
            })
        }
        // retornando usuario
        // não precisa deletar o cookie, pq se o dispositivo atual do usuario tiver sido removido, o middleware ja vai remover automaticamente
        return res.status(200).json({
            msg: "Dispositivo(s) Desconectado(s).",
            "msg-code": 0,
        })
    },
    // obtem o dispositivo do usuario
    obterDispositivos: async (req: Request, res: Response) => {
        // pega o parametro opcional de revogado
        const revogadoSchema = z.object({
            revogado: z.preprocess((rev) => {
                if (typeof rev === "boolean") {
                    return rev
                } else if (typeof rev === "string") {
                    const normalizado = rev.trim().toLowerCase()

                    switch (normalizado) {
                        case "true":
                            return true
                        case "false":
                            return false
                        default:
                            return undefined
                    }
                } else {
                    return undefined
                }
            }, z.boolean("revogado deve ser um booleano").default(false)),
        })

        const dadosBrutos = revogadoSchema.safeParse(req.query)

        if (!dadosBrutos.success) {
            return res.status(400).json({
                msg: "Query Inválida para obter dispositivo.",
                "msg-code": 2,
                erro: z.prettifyError(dadosBrutos.error),
            })
        }
        const { revogado } = dadosBrutos.data

        // pegando os dados do req
        const usuario = req.usuario
        const dispositivo = req.dispositivo

        // chamando o service
        try {
            const dadosDispositivos = await serviceAutenticacao.obterDispositivos({
                revogados: revogado,
                dispositivoAtual: dispositivo,
                usuario,
            })

            if (!dadosDispositivos) {
                return res.status(404).json({
                    msg: "Dispositivo não encontrado.",
                    "msg-code": 6,
                })
            }

            return res.status(200).json({
                dispositivos: dadosDispositivos,
                "msg-code": 0,
            })
        } catch (erro) {
            console.error("Erro no endpoint de obter dispositivos, erro: ", erro)
            return res.status(500).json({
                msg: "Erro Interno no Servidor.",
                "msg-code": 1,
            })
        }
    },
}
