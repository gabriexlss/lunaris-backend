import type { Request, Response } from "express"
import { z } from "zod"
import { criarUsuarioSchema } from "../../db/schema.js"
import { serviceUsuario } from "../../services/usuarios/usuario.service.js"
import { extrairErro } from "../../utils/extrairErros.js"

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
                    console.error("Erro no endpoint de cadastrar usuario, erro: ", erro)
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

            return res.status(200).json({
                usuarios: dadosUsuario,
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
}
