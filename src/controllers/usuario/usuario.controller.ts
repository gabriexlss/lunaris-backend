import type { Request, Response } from "express"
import { z } from "zod"
import { criarUsuarioSchema, editarUsuarioSchema, excluirUsuarioSchema } from "../../db/schema.js"
import { serviceUsuario } from "../../services/usuarios/usuario.service.js"
import { extrairErro } from "../../utils/extrairErros.js"
import { env } from "../../env.js";

// controller do usuario
export const controllerUsuario = {
    // criar usuario
    criarUsuario: async (req: Request, res: Response) => {
        const dadosBrutos = criarUsuarioSchema.safeParse(req.body)

        // validando os dados.
        if (!dadosBrutos.success) {
            return res.status(400).json({
                msg: "Dados Inválidos para criação do usuario.",
                "msg-code": 2,
                erro: z.prettifyError(dadosBrutos.error),
            })
        }
        // desestruturação
        const { nome, username, email, senha } = dadosBrutos.data
        const agente = req.headers["user-agent"] ?? "Desconhecido"
        const ip = req.ip ?? "0.0.0.0"

        // chamando o service
        let token: string
        try {
            ({ token } = await serviceUsuario.criarUsuario({ username, nome, email, senha, ip, agente }))
        } catch (erro) {
            const { message } = extrairErro.erro(erro)

            switch (message) {
                case "EMAIL_UNIQUE":
                    return res.status(409).json({
                        msg: "Email já cadastrado no Lunaris.",
                        "erro-msg": 3,
                    })
                case "USERNAME_UNIQUE":
                    return res.status(409).json({
                        msg: "Username já cadastrado no Lunaris.",
                        "erro-msg": 4,
                    })
                default:
                    console.error("Erro no endpoint de cadastrar usuario, erro: ", erro)
                    return res.status(500).json({
                        msg: "Erro Interno no Servidor.",
                        "erro-msg": 1,
                    })
            }
        }
        return res
                .status(201)
                .cookie("sessao_token", token, {
                    httpOnly: true,
                    secure: env.NODE_ENV === "production",
                    sameSite: "lax",
                    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 dias
                    path: "/",
                })
                .json({
                    msg: "Usuario Criado com sucesso.",
                    "msg-code": 0,
                })
    },
    // edita o usuario
    editarUsuario: async (req: Request, res: Response) => {
        // recebendo dados
        const dadosBrutos = editarUsuarioSchema.safeParse(req.body)

        // validação
        if(!dadosBrutos.success){
            return res.status(400).json({
                msg: "Dados Inválidos para criação do usuario.",
                "msg-code": 2,
                erro: z.prettifyError(dadosBrutos.error),
            })
        }
        // desestruturação
        const { nome, username, senha, email, senhaAtual } = dadosBrutos.data
        const usuario = req.usuario

        // chamando o service
        try {
            await serviceUsuario.editarUsuario({ nome, username, senha, email, senhaAtual, usuario })
        } catch (erro) {
            const { message } = extrairErro.erro(erro)

            switch (message) {
                case "NO_FIELDS_SUBMITTED":
                    return res.status(400).json({
                        msg: "Nenhum campo enviado para editar o usuario.",
                        "erro-msg": 7,
                    })
                case "CURRENT_PASSWORD_NOT_SENT":
                    return res.status(400).json({
                        msg: "Impossivel mudar a senha sem enviar a senha atual.",
                        "erro-msg": 8,
                    })
                case "PASSWORDS_NOT_MATCH":
                    return res.status(401).json({
                        msg: "Senha atual inválida para realizar a troca da senha.",
                        "erro-msg": 9,
                    })
                case "EMAIL_UNIQUE":
                    return res.status(409).json({
                        msg: "Email já cadastrado no Lunaris.",
                        "erro-msg": 3,
                    })
                case "USERNAME_UNIQUE":
                    return res.status(409).json({
                        msg: "Username já cadastrado no Lunaris.",
                        "erro-msg": 4,
                    })
                default:
                    console.error("Erro no endpoint de editar usuario, erro: ", erro)
                    return res.status(500).json({
                        msg: "Erro Interno no Servidor.",
                        "erro-msg": 1,
                    })
                }
            }
            // retornando o usuario
            return res.status(200).json({
            msg: "Usuario Editado com sucesso.",
            "msg-code": 0,
        })
    },
    // obtem o usuario pelo id no cookie
    obterUsuario: async (req: Request, res: Response) => {
        const usuario = req.usuario

        try {
            const dadosUsuario = await serviceUsuario.obterUsuario({ usuario })

            if (!dadosUsuario) {
                return res.status(404).json({
                    msg: "Usuario não encontrado.",
                    "msg-code": 6,
                })
            }
            const usuariosTratados = dadosUsuario.map(({ senha, ...u }) => u)

            return res.status(200).json({
                usuarios: usuariosTratados,
                "msg-code": 0,
            })
        } catch (erro) {
            console.error("Erro no endpoint de obter usuario, erro: ", erro)
            return res.status(500).json({
                msg: "Erro Interno no Servidor.",
                "msg-code": 1,
            })
        }
    },
    // edita o usuario
    excluirUsuario: async (req: Request, res: Response) => {
        // recebendo dados
        const dadosBrutos = excluirUsuarioSchema.safeParse(req.body)

        // validação
        if(!dadosBrutos.success){
            return res.status(400).json({
                msg: "Dados Inválidos para excluir usuario.",
                "msg-code": 2,
                erro: z.prettifyError(dadosBrutos.error),
            })
        }
        // desestruturação
        const { senha } = dadosBrutos.data
        const usuario = req.usuario

        // chamando o service
        try {
            await serviceUsuario.excluirUsuario({ senha, usuario })
        } catch (erro) {
            const { message } = extrairErro.erro(erro)

            switch (message) {
                case "PASSWORDS_NOT_MATCH":
                    return res.status(401).json({
                        msg: "Senha inválida para excluir conta.",
                        "erro-msg": 10,
                    })
                default:
                    console.error("Erro no endpoint de excluir usuario, erro: ", erro)
                    return res.status(500).json({
                        msg: "Erro Interno no Servidor.",
                        "erro-msg": 1,
                    })
                }
            }
            // retornando o usuario
            return res.status(200).json({
            msg: "Usuario excluido com sucesso.",
            "msg-code": 0,
        })
    },
}
