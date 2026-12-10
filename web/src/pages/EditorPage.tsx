import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { articleApi, categoryApi, tagApi } from '@/api'
import type { Category, Tag } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ImageUpload } from '@/components/common/ImageUpload'
import MDEditor from '@uiw/react-md-editor'

export default function EditorPage() {
  // The route param is the article's slug (/editor/:id kept for route compat).
  const { id: slug } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isEdit = !!slug

  // New posts pick their kind from ?type=; editing keeps the article's own kind.
  const [articleType, setArticleType] = useState<'post' | 'note'>(
    searchParams.get('type') === 'note' ? 'note' : 'post'
  )
  const typeLabel = articleType === 'note' ? '手记' : '文稿'

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [coverUrl, setCoverUrl] = useState('')
  const [coverFileId, setCoverFileId] = useState<number | null>(null)
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [saving, setSaving] = useState(false)
  const [articleId, setArticleId] = useState<number | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    categoryApi.list().then((res) => setCategories(res.data.data || []))
    tagApi.list().then((res) => setTags(res.data.data || []))
  }, [])

  useEffect(() => {
    if (isEdit) {
      setLoadError(false)
      articleApi.getBySlug(slug!).then((res) => {
        const a = res.data.data
        setArticleId(a.id)
        setTitle(a.title)
        setContent(a.content)
        setExcerpt(a.excerpt)
        setCoverUrl(a.cover_image_url)
        setCoverFileId(a.cover_file_id)
        setCategoryId(a.category_id)
        setSelectedTagIds(a.tags?.map((t) => t.id) || [])
        if (a.type) setArticleType(a.type)
      }).catch(() => setLoadError(true))
    }
  }, [slug, isEdit])

  const handleSave = async (status: 'draft' | 'published') => {
    if (!title.trim()) {
      setSaveError('请先填写标题')
      return
    }
    if (isEdit && articleId === null) return
    if (articleType === 'note' && status === 'published' && categoryId === null) {
      setSaveError('手记需要选择一个分类')
      return
    }
    setSaveError('')
    setSaving(true)
    try {
      const data = {
        title,
        content,
        excerpt,
        cover_image_url: coverUrl,
        cover_file_id: coverFileId,
        category_id: categoryId,
        tag_ids: selectedTagIds,
        status,
        type: articleType,
      }

      if (isEdit) {
        await articleApi.update(articleId!, data)
      } else {
        await articleApi.create(data)
      }
      navigate(articleType === 'note' ? '/notes' : '/posts')
    } catch (err) {
      console.error('Save failed:', err)
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setSaveError(msg || '保存失败，请稍后重试')
    } finally {
      setSaving(false)
    }
  }

  // 文稿 and 手记 each have their own categories.
  const typeCategories = categories.filter((c) => c.type === articleType)

  const toggleTag = (tagId: number) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    )
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-32 text-center">
        <h1 className="text-2xl font-semibold mb-2">文章加载失败</h1>
        <p className="text-muted-foreground">找不到要编辑的文章，或者你没有权限编辑它</p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">{isEdit ? `编辑${typeLabel}` : `写${typeLabel}`}</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleSave('draft')} disabled={saving || (isEdit && articleId === null)}>
            保存草稿
          </Button>
          <Button onClick={() => handleSave('published')} disabled={saving || (isEdit && articleId === null)}>
            {saving ? '保存中...' : '发布'}
          </Button>
        </div>
      </div>
      {saveError && <p className="-mt-4 mb-6 text-sm text-destructive">{saveError}</p>}

      <div className="space-y-6">
        <div className="space-y-2">
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`${typeLabel}标题`}
            className="text-2xl font-semibold h-14 border-0 px-0 shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/50"
          />
        </div>

        <div className="space-y-2">
          <Label>摘要</Label>
          <Textarea
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="简短描述文章内容..."
            rows={2}
            className="resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>
              分类
              {articleType === 'note' && <span className="ml-1 text-xs font-normal text-muted-foreground">（手记必选）</span>}
            </Label>
            <select
              value={categoryId || ''}
              onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : null)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">{articleType === 'note' ? '选择分类…' : '无分类'}</option>
              {typeCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            {articleType === 'note' && typeCategories.length === 0 && (
              <p className="text-xs text-muted-foreground">
                还没有手记分类，先去<Link to="/admin" className="underline underline-offset-2">后台</Link>建一个
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label>封面图</Label>
            <div className="flex items-center gap-2">
              {coverUrl && <img src={coverUrl} alt="" className="h-9 w-16 object-cover rounded" />}
              <ImageUpload
                onUploaded={(url, fileId) => {
                  setCoverUrl(url)
                  setCoverFileId(fileId)
                }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label>标签</Label>
          <div className="flex gap-1.5 flex-wrap">
            {tags.map((tag) => (
              <Badge
                key={tag.id}
                variant={selectedTagIds.includes(tag.id) ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => toggleTag(tag.id)}
              >
                {tag.name}
              </Badge>
            ))}
          </div>
        </div>

        <div data-color-mode="light">
          <MDEditor
            value={content}
            onChange={(val) => setContent(val || '')}
            height={500}
            preview="live"
          />
        </div>
      </div>
    </div>
  )
}
