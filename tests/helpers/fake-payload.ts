export type Row = Record<string, any>

export type FakeCall = { method: string; args: Record<string, any> }

type Where = Record<string, any> | undefined

const same = (a: unknown, b: unknown) => (a ?? null) === (b ?? null) || String(a ?? '') === String(b ?? '')

function matches(doc: Row, where: Where): boolean {
  if (!where) return true
  if (Array.isArray(where.and)) return where.and.every((w: Where) => matches(doc, w))
  if (Array.isArray(where.or)) return where.or.some((w: Where) => matches(doc, w))
  return Object.entries(where).every(([field, cond]) => {
    const value = doc[field]
    if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
      if ('equals' in cond) return same(value, cond.equals)
      if ('not_equals' in cond) return !same(value, cond.not_equals)
      if ('in' in cond) return (cond.in as unknown[]).some((item) => same(value, item))
      if ('not_in' in cond) return !(cond.not_in as unknown[]).some((item) => same(value, item))
    }
    return same(value, cond)
  })
}

export function createFakePayload(seed: Record<string, Row[]> = {}) {
  const tables: Record<string, Row[]> = {}
  let nextId = 1000
  for (const [collection, rows] of Object.entries(seed)) {
    tables[collection] = rows.map((row) => ({ ...row }))
  }
  const calls: FakeCall[] = []
  const table = (collection: string) => (tables[collection] ??= [])

  const payload = {
    async find(args: Record<string, any>) {
      calls.push({ method: 'find', args })
      const { collection, where, limit = 10, page = 1 } = args
      const docs = table(collection).filter((doc) => matches(doc, where))
      const start = (page - 1) * limit
      return {
        docs: docs.slice(start, start + limit).map((doc) => ({ ...doc })),
        totalDocs: docs.length,
        totalPages: Math.max(1, Math.ceil(docs.length / limit)),
        page,
        limit,
        hasNextPage: start + limit < docs.length,
      }
    },
    async findByID(args: Record<string, any>) {
      calls.push({ method: 'findByID', args })
      const found = table(args.collection).find((doc) => same(doc.id, args.id))
      if (!found) throw new Error(`Not found: ${args.collection}/${args.id}`)
      return { ...found }
    },
    async create(args: Record<string, any>) {
      calls.push({ method: 'create', args })
      const doc = { id: args.data?.id ?? nextId++, ...args.data }
      table(args.collection).push(doc)
      return { ...doc }
    },
    async update(args: Record<string, any>) {
      calls.push({ method: 'update', args })
      const rows = table(args.collection)
      const index = rows.findIndex((doc) => same(doc.id, args.id))
      if (index < 0) throw new Error(`Not found: ${args.collection}/${args.id}`)
      rows[index] = { ...rows[index], ...args.data }
      return { ...rows[index] }
    },
    async delete(args: Record<string, any>) {
      calls.push({ method: 'delete', args })
      const rows = table(args.collection)
      const index = rows.findIndex((doc) => same(doc.id, args.id))
      if (index >= 0) rows.splice(index, 1)
      return { id: args.id }
    },
  }

  return { payload, tables, calls }
}
