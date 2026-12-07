import type { Request, Response } from "express"
import { z } from "zod"
import { criarUsuarioSchema, logarUsuarioSchema } from "../db/schema.js"
import { env } from "../env.js"
import { serviceAutenticacao } from "../services/usuarios/autenticacao.service.js"
import { serviceUsuario } from "../services/usuarios/usuario.service.js"
import { extrairErro } from "../utils/extrairErros.js"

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

        // chamando o service
        try {
            await serviceUsuario.criarUsuario({ username, nome, email, senha })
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
                    console.error(
                        "Erro no endpoint de cadastrar usuario, erro: ",
                        erro,
                    )
                    return res.status(500).json({
                        msg: "Erro Interno no Servidor.",
                        "erro-msg": 1,
                    })
            }
        }
        return res.status(201).json({
            msg: "Usuario Criado com sucesso.",
            "msg-code": 0,
        })
    },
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
        const usuario = req.usuario
        const dispositivo = req.dispositivo
        try {
            // chamando service
            await serviceAutenticacao.desefetivarLogin({ usuario, dispositivo })
        } catch (erro) {
            console.error("Erro no endpoint de deslogar usuario, erro: ", erro)
            return res.status(500).json({
                msg: "Erro Interno no Servidor.",
                "msg-code": 1,
            })
        }
        // limpando cookie e retornando usuario
        return res.status(200).clearCookie("sessao_token", { path: "/" }).json({
            msg: "Usuario Deslogado.",
            "msg-code": 0,
        })
    },
    deslogarDispositivos: async (req: Request, res: Response) => {
        const usuario = req.usuario
        try {
            // chamando service
            await serviceAutenticacao.desefetivarLogin({ usuario })
        } catch (erro) {
            console.error(
                "Erro no endpoint de deslogar dispositivos, erro: ",
                erro,
            )
            return res.status(500).json({
                msg: "Erro Interno no Servidor.",
                "msg-code": 1,
            })
        }
        // limpando cookie e retornando usuario
        return res.status(200).clearCookie("sessao_token", { path: "/" }).json({
            msg: "Dispositivos Deslogados.",
            "msg-code": 0,
        })
    },
}
