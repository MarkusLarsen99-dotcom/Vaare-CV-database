// All fields typed as unknown because Flowcase returns multilingual objects
// like { no: "Rådgiver", int: "Advisor" } for almost every string field.

type AnyObj = Record<string, unknown>

function str(value: unknown): string | undefined {
  if (!value) return undefined
  if (typeof value === "string") return value.trim() || undefined
  if (typeof value === "object") {
    const o = value as Record<string, unknown>
    const v = o.no ?? o.int ?? Object.values(o).find((x) => typeof x === "string" && x)
    return typeof v === "string" ? v.trim() || undefined : undefined
  }
  return undefined
}

function arr(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

function num(value: unknown): number | undefined {
  if (typeof value === "number") return value
  if (typeof value === "string") { const n = parseInt(value); return isNaN(n) ? undefined : n }
  return undefined
}

export interface ParsedEmployee {
  name: string
  email?: string
  title?: string
  phone?: string
  photo?: string
  bio?: string
  nationality?: string
  birthYear?: number
  skills: { name: string; category?: string }[]
  educations: { school: string; degree?: string; field?: string; yearFrom?: number; yearTo?: number }[]
  experiences: { company: string; title?: string; description?: string; yearFrom?: number; yearTo?: number; monthFrom?: number; monthTo?: number }[]
  projects: { name: string; customer?: string; description?: string; role?: string; yearFrom?: number; yearTo?: number; monthFrom?: number; monthTo?: number; skills?: string }[]
  languages: { name: string; level?: string }[]
  certifications: { name: string; issuer?: string; year?: number }[]
}

export function parseFlowcaseJSON(raw: unknown): ParsedEmployee {
  const data = raw as AnyObj
  // Full CV uses "default_cv"; search result has top-level fields
  const cv = (data.default_cv as AnyObj | undefined) ?? data

  const name =
    str(data.name) ?? str(data.navn) ??
    str((cv as AnyObj).name) ?? str((cv as AnyObj).navn) ?? "Ukjent"

  const email = str(data.email) ?? str((cv as AnyObj).email)
  const phone = str(data.telephone) ?? str(data.phone) ??
    str((cv as AnyObj).telephone) ?? str((cv as AnyObj).phone)
  // Image kan ligge på data.image, cv.image, eller data.cv.image (search-respons)
  const imgObj = (data.image ?? (cv as AnyObj).image ?? (data.cv as AnyObj | undefined)?.image) as AnyObj | undefined
  const thumbObj = imgObj?.thumb as AnyObj | undefined
  const smallThumbObj = imgObj?.small_thumb as AnyObj | undefined
  const photo = str(imgObj?.url) ?? str(thumbObj?.url) ?? str(smallThumbObj?.url)
  const nationality = str(data.nationality) ?? str(data.country_code)
  const birthYear = num(data.born)

  const title = str((cv as AnyObj).title) ??
    str(((cv as AnyObj).titles as AnyObj)?.no) ??
    str(data.title)

  const bio = str((cv as AnyObj).bio) ??
    str((cv as AnyObj).long_description) ??
    str((cv as AnyObj).description)

  // Skills from technologies array
  const skills: ParsedEmployee["skills"] = []
  for (const cat of arr((cv as AnyObj).technologies)) {
    const c = cat as AnyObj
    const catName = str(c.name)
    for (const group of arr(c.uncategorizedSkills)) {
      const g = group as AnyObj
      for (const tag of arr(g.tags)) {
        const t = tag as AnyObj
        const n = str(t.name) ?? (typeof tag === "string" ? tag : undefined)
        if (n) skills.push({ name: n, category: catName })
      }
    }
  }

  // Education
  const educations: ParsedEmployee["educations"] = arr((cv as AnyObj).educations).map((e) => {
    const ed = e as AnyObj
    return {
      school: str(ed.school) ?? str(ed.institution) ?? "Ukjent skole",
      degree: str(ed.degree),
      field: str(ed.description) ?? str(ed.field),
      yearFrom: num(ed.year_from),
      yearTo: num(ed.year_to),
    }
  })

  // Work experience
  const experiences: ParsedEmployee["experiences"] = arr((cv as AnyObj).work_experiences).map((w) => {
    const we = w as AnyObj
    return {
      company: str(we.employer) ?? str(we.company) ?? "Ukjent",
      title: str(we.title),
      description: str(we.long_description) ?? str(we.description),
      yearFrom: num(we.year_from),
      yearTo: num(we.year_to),
      monthFrom: num(we.month_from),
      monthTo: num(we.month_to),
    }
  })

  // Projects
  const projects: ParsedEmployee["projects"] = arr((cv as AnyObj).project_experiences).map((p) => {
    const proj = p as AnyObj
    const roles = arr(proj.roles)
      .map((r) => str((r as AnyObj).name))
      .filter(Boolean)
      .join(", ")

    const projSkills = arr(proj.project_experience_skills)
      .flatMap((s) => arr((s as AnyObj).tags))
      .map((t) => str((t as AnyObj).name) ?? (typeof t === "string" ? t : undefined))
      .filter((x): x is string => Boolean(x))

    const customer = str(proj.customer)
    const desc = str(proj.long_description) ?? str(proj.description)

    return {
      name: customer ?? (desc ? desc.slice(0, 60) : "Prosjekt"),
      customer,
      description: desc,
      role: roles || undefined,
      yearFrom: num(proj.year_from),
      yearTo: num(proj.year_to),
      monthFrom: num(proj.month_from),
      monthTo: num(proj.month_to),
      skills: projSkills.length ? JSON.stringify(projSkills) : undefined,
    }
  })

  // Languages
  const languages: ParsedEmployee["languages"] = arr((cv as AnyObj).languages).map((l) => {
    const lang = l as AnyObj
    const level = lang.level
    return {
      name: str(lang.name) ?? str(lang.language) ?? "Ukjent",
      level: typeof level === "number" ? String(level) : str(level),
    }
  })

  // Certifications
  const certifications: ParsedEmployee["certifications"] = arr((cv as AnyObj).certifications).map((c) => {
    const cert = c as AnyObj
    return {
      name: str(cert.name) ?? "Ukjent",
      issuer: str(cert.organiser) ?? str(cert.issuer),
      year: num(cert.year),
    }
  })

  return { name, email, title, phone, photo, bio, nationality, birthYear, skills, educations, experiences, projects, languages, certifications }
}
