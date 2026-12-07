import type { NextFunction, Request, Response } from "express"
import { serviceAutenticacao } from "../services/usuarios/autenticacao.service.js"

export const middlewareAutenticacao = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    // pegando o cookie
    const { sessao_token: cookie } = req.cookies

    // se vier undefined ja manda embora
    if (typeof cookie !== "string") {
        return res.status(401).json({
            msg: "Cookie Ausente ou Inválido.",
            "msg-code": 6,
        })
    }
    const payload = await serviceAutenticacao.validarJWT({ token: cookie })

    if (!payload) {
        return res.status(401).clearCookie("sessao_token", { path: "/" }).json({
            msg: "Cookie Ausente ou Inválido.",
            "msg-code": 6,
        })
    }
    // salvando na requisição e avançando. ps: coloquei o return so pro vscode nao ficar pertubando dizendo q nem todos os caminhos retornam um valor
    req.usuario = payload.usuario
    req.dispositivo = payload.dispositivo
    next()
    return
}
