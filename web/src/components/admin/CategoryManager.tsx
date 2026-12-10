import { useEffect, useState } from 'react'
import { categoryApi } from '@/api'
import type { ArticleType, Category } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

const KINDS: { type: ArticleType; label: string; hint: string }[] = [
  { type: 'post', label: '文稿分类', hint: '正式内容，比如技术维护、教程' },
  { type: 'note', label: '手记分类', hint: '琐碎记录，写手记时必须选一个' },
]

function errorMessage(err: unknown, fallback: string): string {
  const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
  return msg || fallback
}

// Categories for 文稿 and 手记 are managed separately: each kind has its own
// list, and the editor only offers the categories of the kind being written.
export function CategoryManager() {
  const [kind, setKind] = useState<ArticleType>('post')
  const [categories, setCategories] = useState<Category[]>([])
  const [name, setName] = useState('')
  const [desc, setDesc] = useState('')
  const [error, setError] = useState('')

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [editOrder, setEditOrder] = useState(0)

  const fetchCategories = () =>
    categoryApi.list().then((res) => setCategories(res.data.data || []))

  useEffect(() => {
    fetchCategories()
  }, [])

  const list = categories.filter((c) => c.type === kind)
  const current = KINDS.find((k) => k.type === kind)!

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setError('')
    try {
      const nextOrder = list.reduce((max, c) => Math.max(max, c.sort_order), 0) + 1
      await categoryApi.create({ name: name.trim(), description: desc.trim(), sort_order: nextOrder, type: kind })
      setName('')
      setDesc('')
      fetchCategories()
    } catch (err) {
      setError(errorMessage(err, '添加失败，可能已有同名分类'))
    }
  }

  const startEdit = (cat: Category) => {
    setEditingId(cat.id)
    setEditName(cat.name)
    setEditDesc(cat.description)
    setEditOrder(cat.sort_order)
    setError('')
  }

  const handleUpdate = async (id: number) => {
    if (!editName.trim()) return
    try {
      await categoryApi.update(id, { name: editName.trim(), description: editDesc.trim(), sort_order: editOrder })
      setEditingId(null)
      fetchCategories()
    } catch (err) {
      setError(errorMessage(err, '保存失败，可能已有同名分类'))
    }
  }

  const handleDelete = async (cat: Category) => {
    const warning =
      cat.article_count > 0
        ? `「${cat.name}」下有 ${cat.article_count} 篇内容，删除后它们会变成未分类。确定删除吗？`
        : `确定删除「${cat.name}」吗？`
    if (!window.confirm(warning)) return
    await categoryApi.delete(cat.id)
    fetchCategories()
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">分类管理</CardTitle>
        <CardDescription>文稿和手记各自有一套分类</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="inline-flex rounded-full bg-secondary p-1">
          {KINDS.map((k) => (
            <button
              key={k.type}
              type="button"
              onClick={() => {
                setKind(k.type)
                setEditingId(null)
                setError('')
              }}
              className={cn(
                'rounded-full px-3 py-1 text-xs transition-colors',
                kind === k.type ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {k.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{current.hint}</p>

        <form onSubmit={handleCreate} className="space-y-3">
          <div className="space-y-1">
            <Label>名称</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="分类名称" />
          </div>
          <div className="space-y-1">
            <Label>描述</Label>
            <Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="可选，会显示在手记分类页顶部" />
          </div>
          <Button type="submit" size="sm">添加{current.label}</Button>
        </form>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Separator />

        <div className="space-y-1">
          {list.map((cat) =>
            editingId === cat.id ? (
              <div key={cat.id} className="space-y-2 rounded-lg bg-secondary/40 p-3">
                <Input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="分类名称" />
                <Input value={editDesc} onChange={(e) => setEditDesc(e.target.value)} placeholder="描述" />
                <div className="flex items-center gap-2">
                  <Label className="text-xs shrink-0">排序</Label>
                  <Input
                    type="number"
                    value={editOrder}
                    onChange={(e) => setEditOrder(Number(e.target.value) || 0)}
                    className="h-8 w-20"
                  />
                  <span className="text-xs text-muted-foreground">数字小的排前面</span>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="h-7 text-xs" onClick={() => handleUpdate(cat.id)}>保存</Button>
                  <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setEditingId(null)}>取消</Button>
                </div>
              </div>
            ) : (
              <div key={cat.id} className="flex items-center justify-between gap-2 py-1">
                <div className="min-w-0">
                  <span className="text-sm font-medium">{cat.name}</span>
                  <span className="ml-2 text-xs text-muted-foreground">{cat.article_count} 篇</span>
                  {cat.description && <p className="truncate text-xs text-muted-foreground">{cat.description}</p>}
                </div>
                <div className="flex shrink-0">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => startEdit(cat)}>
                    编辑
                  </Button>
                  <Button variant="ghost" size="sm" className="text-destructive h-7 text-xs" onClick={() => handleDelete(cat)}>
                    删除
                  </Button>
                </div>
              </div>
            ),
          )}
          {list.length === 0 && <p className="text-sm text-muted-foreground">还没有{current.label}</p>}
        </div>
      </CardContent>
    </Card>
  )
}
