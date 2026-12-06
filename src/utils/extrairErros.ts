import { DrizzleQueryError } from "drizzle-orm"

interface pgError {
    code?: string
    constraint?: string
    constraint_name?: string
}

export const extrairErro = {
    pg: (erro: unknown) => {
        if (erro instanceof DrizzleQueryError && erro.cause) {
            const pgError = erro.cause as pgError

            const constraint = pgError.constraint ?? pgError.constraint_name
            const { code } = pgError

            return { code, constraint }
        }
        const code = undefined
        const constraint = undefined

        return { code, constraint }
    },
    erro: (erro: unknown) => {
        if (erro instanceof Error && erro.message) {
            return { message: erro.message }
        }
        return { message: undefined }
    },
}
