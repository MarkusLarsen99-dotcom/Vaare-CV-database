"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Plus, Trash2, Pencil, Check, X } from "lucide-react"

type Skill = { id: string; name: string; category: string | null }
type Experience = { id: string; company: string; title: string | null; description: string | null; yearFrom: number | null; yearTo: number | null; monthFrom: number | null; monthTo: number | null }
type Project = { id: string; name: string; customer: string | null; description: string | null; role: string | null; yearFrom: number | null; yearTo: number | null; monthFrom: number | null; monthTo: number | null; skills: string | null }
type Education = { id: string; school: string; degree: string | null; field: string | null; yearFrom: number | null; yearTo: number | null }
type Certification = { id: string; name: string; issuer: string | null; year: number | null }
type Language = { id: string; name: string; level: string | null }

type Employee = {
  id: string; name: string; email: string | null; title: string | null
  phone: string | null; bio: string | null
  skills: Skill[]; experiences: Experience[]; projects: Project[]
  educations: Education[]; certifications: Certification[]; languages: Language[]
}

function n(v: number | null | undefined): string { return v != null ? String(v) : "" }

async function apiCall(employeeId: string, type: string, method: string, itemId?: string, body?: unknown) {
  const url = itemId
    ? `/api/employees/${employeeId}/cv/${type}/${itemId}`
    : `/api/employees/${employeeId}/cv/${type}/new`
  return fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  })
}

// ─── Field helpers ────────────────────────────────────────────────────────
function Input({ label, value, onChange, type = "text", className = "" }: {
  label: string; value: string; onChange: (v: string) => void; type?: string; className?: string
}) {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="px-3 py-2 rounded-lg border border-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary"
      />
    </label>
  )
}

function Textarea({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <textarea
        value={value}
        rows={3}
        onChange={e => onChange(e.target.value)}
        className="px-3 py-2 rounded-lg border border-border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
      />
    </label>
  )
}

// ─── Section wrapper ──────────────────────────────────────────────────────
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card rounded-xl border border-border">
      <h2 className="font-semibold text-sm px-5 py-3 border-b border-border text-foreground">{title}</h2>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  )
}

// ─── Delete button ────────────────────────────────────────────────────────
function DeleteBtn({ onDelete }: { onDelete: () => void }) {
  const [confirm, setConfirm] = useState(false)
  return confirm ? (
    <div className="flex gap-1">
      <button onClick={onDelete} className="p-1.5 rounded bg-red-100 text-red-600 hover:bg-red-200"><Check size={13} /></button>
      <button onClick={() => setConfirm(false)} className="p-1.5 rounded bg-muted text-muted-foreground hover:bg-border"><X size={13} /></button>
    </div>
  ) : (
    <button onClick={() => setConfirm(true)} className="p-1.5 rounded text-muted-foreground hover:text-red-500 hover:bg-red-50"><Trash2 size={14} /></button>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
export function CvEditor({ employee: init }: { employee: Employee }) {
  const router = useRouter()
  const [emp, setEmp] = useState(init)
  const eid = emp.id

  // Basic info
  const [basicEdit, setBasicEdit] = useState(false)
  const [basic, setBasic] = useState({ title: emp.title ?? "", phone: emp.phone ?? "", bio: emp.bio ?? "" })

  async function saveBasic() {
    await fetch(`/api/employees/${eid}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(basic),
    })
    setEmp(e => ({ ...e, title: basic.title || null, phone: basic.phone || null, bio: basic.bio || null }))
    setBasicEdit(false)
  }

  // ── Generic helpers ──
  async function deleteItem(type: string, itemId: string) {
    await apiCall(eid, type, "DELETE", itemId)
    refresh()
  }

  async function saveItem(type: string, body: unknown, itemId?: string) {
    if (itemId) await apiCall(eid, type, "PUT", itemId, body)
    else await apiCall(eid, type, "POST", undefined, body)
    refresh()
  }

  function refresh() { router.refresh(); setEmp(e => ({ ...e })) }

  return (
    <div className="p-6 max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <Link href={`/dashboard/employees/${eid}`} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={14} /> Tilbake til CV
        </Link>
        <h1 className="font-bold text-lg text-foreground">Rediger CV – {emp.name}</h1>
      </div>

      {/* ── Grunninfo ── */}
      <Section title="Grunninfo">
        {basicEdit ? (
          <div className="space-y-3">
            <Input label="Tittel" value={basic.title} onChange={v => setBasic(b => ({ ...b, title: v }))} />
            <Input label="Telefon" value={basic.phone} onChange={v => setBasic(b => ({ ...b, phone: v }))} />
            <Textarea label="Bio" value={basic.bio} onChange={v => setBasic(b => ({ ...b, bio: v }))} />
            <div className="flex gap-2">
              <button onClick={saveBasic} className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:opacity-90">Lagre</button>
              <button onClick={() => setBasicEdit(false)} className="px-4 py-2 bg-muted text-sm rounded-lg hover:bg-border">Avbryt</button>
            </div>
          </div>
        ) : (
          <div className="space-y-1 text-sm">
            <p><span className="text-muted-foreground">Tittel:</span> {emp.title ?? "–"}</p>
            <p><span className="text-muted-foreground">Telefon:</span> {emp.phone ?? "–"}</p>
            <p><span className="text-muted-foreground">Bio:</span> {emp.bio ?? "–"}</p>
            <button onClick={() => setBasicEdit(true)} className="mt-2 flex items-center gap-1.5 text-sm text-primary hover:underline">
              <Pencil size={13} /> Rediger
            </button>
          </div>
        )}
      </Section>

      {/* ── Ferdigheter ── */}
      <SkillsSection employeeId={eid} skills={emp.skills} onSave={saveItem} onDelete={deleteItem} />

      {/* ── Erfaring ── */}
      <ExperienceSection employeeId={eid} items={emp.experiences} onSave={saveItem} onDelete={deleteItem} />

      {/* ── Prosjekter ── */}
      <ProjectSection employeeId={eid} items={emp.projects} onSave={saveItem} onDelete={deleteItem} />

      {/* ── Utdanning ── */}
      <EducationSection employeeId={eid} items={emp.educations} onSave={saveItem} onDelete={deleteItem} />

      {/* ── Sertifiseringer ── */}
      <CertSection employeeId={eid} items={emp.certifications} onSave={saveItem} onDelete={deleteItem} />

      {/* ── Språk ── */}
      <LanguageSection employeeId={eid} items={emp.languages} onSave={saveItem} onDelete={deleteItem} />
    </div>
  )
}

// ─── Skills ───────────────────────────────────────────────────────────────
function SkillsSection({ employeeId, skills, onSave, onDelete }: {
  employeeId: string; skills: Skill[]
  onSave: (t: string, b: unknown, id?: string) => void
  onDelete: (t: string, id: string) => void
}) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState(""); const [cat, setCat] = useState("")

  return (
    <Section title="Ferdigheter">
      <div className="flex flex-wrap gap-2">
        {skills.map(s => (
          <div key={s.id} className="flex items-center gap-1 px-3 py-1 bg-muted rounded-full text-sm">
            {s.name}
            <button onClick={() => onDelete("skills", s.id)} className="text-muted-foreground hover:text-red-500 ml-1"><X size={12} /></button>
          </div>
        ))}
      </div>
      {adding ? (
        <div className="flex gap-2 items-end mt-2">
          <Input label="Navn" value={name} onChange={setName} className="flex-1" />
          <Input label="Kategori" value={cat} onChange={setCat} className="flex-1" />
          <button onClick={() => { onSave("skills", { name, category: cat || null }); setName(""); setCat(""); setAdding(false) }}
            className="mb-0.5 px-3 py-2 bg-primary text-white text-sm rounded-lg hover:opacity-90">Legg til</button>
          <button onClick={() => setAdding(false)} className="mb-0.5 px-3 py-2 bg-muted text-sm rounded-lg hover:bg-border">Avbryt</button>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} className="flex items-center gap-1.5 text-sm text-primary hover:underline mt-1">
          <Plus size={14} /> Legg til ferdighet
        </button>
      )}
    </Section>
  )
}

// ─── Experience ────────────────────────────────────────────────────────────
function ExperienceSection({ items, onSave, onDelete }: {
  employeeId: string; items: Experience[]
  onSave: (t: string, b: unknown, id?: string) => void
  onDelete: (t: string, id: string) => void
}) {
  const empty = { company: "", title: "", description: "", yearFrom: "", yearTo: "", monthFrom: "", monthTo: "" }
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState(empty)

  function startEdit(item: Experience) {
    setEditing(item.id)
    setForm({ company: item.company, title: item.title ?? "", description: item.description ?? "", yearFrom: n(item.yearFrom), yearTo: n(item.yearTo), monthFrom: n(item.monthFrom), monthTo: n(item.monthTo) })
  }

  function save() {
    const body = { company: form.company, title: form.title || null, description: form.description || null, yearFrom: form.yearFrom ? +form.yearFrom : null, yearTo: form.yearTo ? +form.yearTo : null, monthFrom: form.monthFrom ? +form.monthFrom : null, monthTo: form.monthTo ? +form.monthTo : null }
    onSave("experiences", body, editing === "new" ? undefined : editing ?? undefined)
    setEditing(null); setForm(empty)
  }

  return (
    <Section title="Arbeidserfaring">
      {items.map(item => (
        <div key={item.id} className="border border-border rounded-lg p-3">
          {editing === item.id ? (
            <ExperienceForm form={form} setForm={setForm} onSave={save} onCancel={() => setEditing(null)} />
          ) : (
            <div className="flex justify-between items-start">
              <div>
                <p className="font-medium text-sm text-foreground">{item.company}</p>
                {item.title && <p className="text-xs text-muted-foreground">{item.title}</p>}
                <p className="text-xs text-muted-foreground">{n(item.yearFrom)}–{n(item.yearTo) || "nå"}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => startEdit(item)} className="p-1.5 rounded text-muted-foreground hover:text-primary hover:bg-primary/10"><Pencil size={13} /></button>
                <DeleteBtn onDelete={() => onDelete("experiences", item.id)} />
              </div>
            </div>
          )}
        </div>
      ))}
      {editing === "new" ? (
        <div className="border border-border rounded-lg p-3">
          <ExperienceForm form={form} setForm={setForm} onSave={save} onCancel={() => { setEditing(null); setForm(empty) }} />
        </div>
      ) : (
        <button onClick={() => { setEditing("new"); setForm(empty) }} className="flex items-center gap-1.5 text-sm text-primary hover:underline">
          <Plus size={14} /> Legg til erfaring
        </button>
      )}
    </Section>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ExperienceForm({ form, setForm, onSave, onCancel }: {
  form: Record<string, string>; setForm: (f: any) => void
  onSave: () => void; onCancel: () => void
}) {
  const s = (k: string) => (v: string) => setForm({ ...form, [k]: v })
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Input label="Firma *" value={form.company} onChange={s("company")} />
        <Input label="Tittel" value={form.title} onChange={s("title")} />
      </div>
      <div className="grid grid-cols-4 gap-2">
        <Input label="Fra år" value={form.yearFrom} onChange={s("yearFrom")} type="number" />
        <Input label="Fra mnd" value={form.monthFrom} onChange={s("monthFrom")} type="number" />
        <Input label="Til år" value={form.yearTo} onChange={s("yearTo")} type="number" />
        <Input label="Til mnd" value={form.monthTo} onChange={s("monthTo")} type="number" />
      </div>
      <Textarea label="Beskrivelse" value={form.description} onChange={s("description")} />
      <FormButtons onSave={onSave} onCancel={onCancel} />
    </div>
  )
}

// ─── Projects ─────────────────────────────────────────────────────────────
function ProjectSection({ items, onSave, onDelete }: {
  employeeId: string; items: Project[]
  onSave: (t: string, b: unknown, id?: string) => void
  onDelete: (t: string, id: string) => void
}) {
  const empty = { name: "", customer: "", description: "", role: "", yearFrom: "", yearTo: "", monthFrom: "", monthTo: "", skills: "" }
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState(empty)

  function startEdit(item: Project) {
    setEditing(item.id)
    const skills = item.skills ? (JSON.parse(item.skills) as string[]).join(", ") : ""
    setForm({ name: item.name, customer: item.customer ?? "", description: item.description ?? "", role: item.role ?? "", yearFrom: n(item.yearFrom), yearTo: n(item.yearTo), monthFrom: n(item.monthFrom), monthTo: n(item.monthTo), skills })
  }

  function save() {
    const skillArr = form.skills ? form.skills.split(",").map(s => s.trim()).filter(Boolean) : []
    const body = { name: form.name, customer: form.customer || null, description: form.description || null, role: form.role || null, yearFrom: form.yearFrom ? +form.yearFrom : null, yearTo: form.yearTo ? +form.yearTo : null, monthFrom: form.monthFrom ? +form.monthFrom : null, monthTo: form.monthTo ? +form.monthTo : null, skills: skillArr }
    onSave("projects", body, editing === "new" ? undefined : editing ?? undefined)
    setEditing(null); setForm(empty)
  }

  return (
    <Section title="Prosjekter">
      {items.map(item => (
        <div key={item.id} className="border border-border rounded-lg p-3">
          {editing === item.id ? (
            <ProjectForm form={form} setForm={setForm} onSave={save} onCancel={() => setEditing(null)} />
          ) : (
            <div className="flex justify-between items-start">
              <div>
                <p className="font-medium text-sm text-foreground">{item.name}</p>
                {item.customer && <p className="text-xs text-muted-foreground">Kunde: {item.customer}</p>}
                {item.role && <p className="text-xs text-muted-foreground">{item.role}</p>}
                <p className="text-xs text-muted-foreground">{n(item.yearFrom)}–{n(item.yearTo) || "nå"}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => startEdit(item)} className="p-1.5 rounded text-muted-foreground hover:text-primary hover:bg-primary/10"><Pencil size={13} /></button>
                <DeleteBtn onDelete={() => onDelete("projects", item.id)} />
              </div>
            </div>
          )}
        </div>
      ))}
      {editing === "new" ? (
        <div className="border border-border rounded-lg p-3">
          <ProjectForm form={form} setForm={setForm} onSave={save} onCancel={() => { setEditing(null); setForm(empty) }} />
        </div>
      ) : (
        <button onClick={() => { setEditing("new"); setForm(empty) }} className="flex items-center gap-1.5 text-sm text-primary hover:underline">
          <Plus size={14} /> Legg til prosjekt
        </button>
      )}
    </Section>
  )
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ProjectForm({ form, setForm, onSave, onCancel }: {
  form: Record<string, string>; setForm: (f: any) => void
  onSave: () => void; onCancel: () => void
}) {
  const s = (k: string) => (v: string) => setForm({ ...form, [k]: v })
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Input label="Prosjektnavn *" value={form.name} onChange={s("name")} />
        <Input label="Kunde" value={form.customer} onChange={s("customer")} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input label="Rolle" value={form.role} onChange={s("role")} />
        <Input label="Teknologier (kommaseparert)" value={form.skills} onChange={s("skills")} />
      </div>
      <div className="grid grid-cols-4 gap-2">
        <Input label="Fra år" value={form.yearFrom} onChange={s("yearFrom")} type="number" />
        <Input label="Fra mnd" value={form.monthFrom} onChange={s("monthFrom")} type="number" />
        <Input label="Til år" value={form.yearTo} onChange={s("yearTo")} type="number" />
        <Input label="Til mnd" value={form.monthTo} onChange={s("monthTo")} type="number" />
      </div>
      <Textarea label="Beskrivelse" value={form.description} onChange={s("description")} />
      <FormButtons onSave={onSave} onCancel={onCancel} />
    </div>
  )
}

// ─── Education ────────────────────────────────────────────────────────────
function EducationSection({ items, onSave, onDelete }: {
  employeeId: string; items: Education[]
  onSave: (t: string, b: unknown, id?: string) => void
  onDelete: (t: string, id: string) => void
}) {
  const empty = { school: "", degree: "", field: "", yearFrom: "", yearTo: "" }
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState(empty)

  function startEdit(item: Education) {
    setEditing(item.id)
    setForm({ school: item.school, degree: item.degree ?? "", field: item.field ?? "", yearFrom: n(item.yearFrom), yearTo: n(item.yearTo) })
  }

  function save() {
    const body = { school: form.school, degree: form.degree || null, field: form.field || null, yearFrom: form.yearFrom ? +form.yearFrom : null, yearTo: form.yearTo ? +form.yearTo : null }
    onSave("educations", body, editing === "new" ? undefined : editing ?? undefined)
    setEditing(null); setForm(empty)
  }

  const s = (k: string) => (v: string) => setForm({ ...form, [k]: v })

  return (
    <Section title="Utdanning">
      {items.map(item => (
        <div key={item.id} className="border border-border rounded-lg p-3">
          {editing === item.id ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Input label="Skole *" value={form.school} onChange={s("school")} />
                <Input label="Grad" value={form.degree} onChange={s("degree")} />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <Input label="Studieretning" value={form.field} onChange={s("field")} />
                <Input label="Fra år" value={form.yearFrom} onChange={s("yearFrom")} type="number" />
                <Input label="Til år" value={form.yearTo} onChange={s("yearTo")} type="number" />
              </div>
              <FormButtons onSave={save} onCancel={() => setEditing(null)} />
            </div>
          ) : (
            <div className="flex justify-between">
              <div>
                <p className="font-medium text-sm text-foreground">{item.school}</p>
                {item.degree && <p className="text-xs text-muted-foreground">{item.degree}{item.field ? ` – ${item.field}` : ""}</p>}
                <p className="text-xs text-muted-foreground">{n(item.yearFrom)}–{n(item.yearTo)}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => startEdit(item)} className="p-1.5 rounded text-muted-foreground hover:text-primary hover:bg-primary/10"><Pencil size={13} /></button>
                <DeleteBtn onDelete={() => onDelete("educations", item.id)} />
              </div>
            </div>
          )}
        </div>
      ))}
      {editing === "new" ? (
        <div className="border border-border rounded-lg p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Input label="Skole *" value={form.school} onChange={s("school")} />
            <Input label="Grad" value={form.degree} onChange={s("degree")} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Input label="Studieretning" value={form.field} onChange={s("field")} />
            <Input label="Fra år" value={form.yearFrom} onChange={s("yearFrom")} type="number" />
            <Input label="Til år" value={form.yearTo} onChange={s("yearTo")} type="number" />
          </div>
          <FormButtons onSave={save} onCancel={() => { setEditing(null); setForm(empty) }} />
        </div>
      ) : (
        <button onClick={() => { setEditing("new"); setForm(empty) }} className="flex items-center gap-1.5 text-sm text-primary hover:underline">
          <Plus size={14} /> Legg til utdanning
        </button>
      )}
    </Section>
  )
}

// ─── Certifications ────────────────────────────────────────────────────────
function CertSection({ items, onSave, onDelete }: {
  employeeId: string; items: Certification[]
  onSave: (t: string, b: unknown, id?: string) => void
  onDelete: (t: string, id: string) => void
}) {
  const empty = { name: "", issuer: "", year: "" }
  const [editing, setEditing] = useState<string | null>(null)
  const [form, setForm] = useState(empty)
  const s = (k: string) => (v: string) => setForm({ ...form, [k]: v })

  function save() {
    const body = { name: form.name, issuer: form.issuer || null, year: form.year ? +form.year : null }
    onSave("certifications", body, editing === "new" ? undefined : editing ?? undefined)
    setEditing(null); setForm(empty)
  }

  return (
    <Section title="Sertifiseringer">
      {items.map(item => (
        <div key={item.id} className="border border-border rounded-lg p-3">
          {editing === item.id ? (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-2">
                <Input label="Navn *" value={form.name} onChange={s("name")} />
                <Input label="Utstedt av" value={form.issuer} onChange={s("issuer")} />
                <Input label="År" value={form.year} onChange={s("year")} type="number" />
              </div>
              <FormButtons onSave={save} onCancel={() => setEditing(null)} />
            </div>
          ) : (
            <div className="flex justify-between">
              <div>
                <p className="font-medium text-sm text-foreground">{item.name}</p>
                <p className="text-xs text-muted-foreground">{[item.issuer, item.year].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => { setEditing(item.id); setForm({ name: item.name, issuer: item.issuer ?? "", year: n(item.year) }) }} className="p-1.5 rounded text-muted-foreground hover:text-primary hover:bg-primary/10"><Pencil size={13} /></button>
                <DeleteBtn onDelete={() => onDelete("certifications", item.id)} />
              </div>
            </div>
          )}
        </div>
      ))}
      {editing === "new" ? (
        <div className="border border-border rounded-lg p-3 space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <Input label="Navn *" value={form.name} onChange={s("name")} />
            <Input label="Utstedt av" value={form.issuer} onChange={s("issuer")} />
            <Input label="År" value={form.year} onChange={s("year")} type="number" />
          </div>
          <FormButtons onSave={save} onCancel={() => { setEditing(null); setForm(empty) }} />
        </div>
      ) : (
        <button onClick={() => { setEditing("new"); setForm(empty) }} className="flex items-center gap-1.5 text-sm text-primary hover:underline">
          <Plus size={14} /> Legg til sertifisering
        </button>
      )}
    </Section>
  )
}

// ─── Languages ─────────────────────────────────────────────────────────────
function LanguageSection({ items, onSave, onDelete }: {
  employeeId: string; items: Language[]
  onSave: (t: string, b: unknown, id?: string) => void
  onDelete: (t: string, id: string) => void
}) {
  const empty = { name: "", level: "" }
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(empty)
  const s = (k: string) => (v: string) => setForm({ ...form, [k]: v })

  return (
    <Section title="Språk">
      {items.map(item => (
        <div key={item.id} className="flex justify-between items-center py-1.5 border-b border-border last:border-0">
          <span className="text-sm text-foreground">{item.name}{item.level ? ` — ${item.level}` : ""}</span>
          <DeleteBtn onDelete={() => onDelete("languages", item.id)} />
        </div>
      ))}
      {adding ? (
        <div className="flex gap-2 items-end mt-2">
          <Input label="Språk *" value={form.name} onChange={s("name")} className="flex-1" />
          <Input label="Nivå" value={form.level} onChange={s("level")} className="flex-1" />
          <button onClick={() => { onSave("languages", { name: form.name, level: form.level || null }); setForm(empty); setAdding(false) }}
            className="mb-0.5 px-3 py-2 bg-primary text-white text-sm rounded-lg hover:opacity-90">Legg til</button>
          <button onClick={() => setAdding(false)} className="mb-0.5 px-3 py-2 bg-muted text-sm rounded-lg hover:bg-border">Avbryt</button>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} className="flex items-center gap-1.5 text-sm text-primary hover:underline mt-1">
          <Plus size={14} /> Legg til språk
        </button>
      )}
    </Section>
  )
}

function FormButtons({ onSave, onCancel }: { onSave: () => void; onCancel: () => void }) {
  return (
    <div className="flex gap-2 pt-1">
      <button onClick={onSave} className="px-4 py-1.5 bg-primary text-white text-sm font-medium rounded-lg hover:opacity-90">Lagre</button>
      <button onClick={onCancel} className="px-4 py-1.5 bg-muted text-sm rounded-lg hover:bg-border">Avbryt</button>
    </div>
  )
}
