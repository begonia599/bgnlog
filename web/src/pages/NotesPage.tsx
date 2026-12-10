import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { articleApi, categoryApi } from '@/api'
import type { Article, Category } from '@/types'
import { ArticleCard } from '@/components/article/ArticleCard'
import { Pagination } from '@/components/common/Pagination'
import { buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { motion } from 'framer-motion'
import { PenLine } from 'lucide-react'
import { cn } from '@/lib/utils'

// 手记 are organized by their own categories: a category rail on the left
// (a scrollable chip row on mobile) and the filtered list on the right.
export default function NotesPage() {
    const [searchParams, setSearchParams] = useSearchParams()
    const { isAdmin } = useAuth()
    const page = parseInt(searchParams.get('page') || '1')
    const categoryFilter = searchParams.get('category') || ''

    const [notes, setNotes] = useState<Article[]>([])
    const [total, setTotal] = useState(0)
    const [allTotal, setAllTotal] = useState(0)
    const [categories, setCategories] = useState<Category[]>([])
    // Which page/category the current list belongs to; loading until it matches.
    const [loadedKey, setLoadedKey] = useState('')
    const requestKey = `${page}|${categoryFilter}`
    const loading = loadedKey !== requestKey

    useEffect(() => {
        categoryApi.list('note').then((res) => setCategories(res.data.data || []))
        articleApi
            .list({ page: 1, page_size: 1, type: 'note' })
            .then((res) => setAllTotal(res.data.data.pagination.total))
    }, [])

    useEffect(() => {
        articleApi
            .list({ page, page_size: 10, type: 'note', category: categoryFilter })
            .then((res) => {
                const data = res.data.data
                setNotes(data.items || [])
                setTotal(data.pagination.total)
            })
            .catch(() => {
                setNotes([])
                setTotal(0)
            })
            .finally(() => setLoadedKey(`${page}|${categoryFilter}`))
    }, [page, categoryFilter])

    const selectCategory = (slug: string) => {
        setSearchParams(slug ? { category: slug } : {})
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    // Readers only see categories that have something in them.
    const visibleCategories = categories.filter(
        (c) => c.article_count > 0 || c.slug === categoryFilter,
    )
    const activeCategory = categories.find((c) => c.slug === categoryFilter)

    const railItem = (active: boolean) =>
        cn(
            'flex items-center justify-between gap-3 whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors duration-200',
            'md:rounded-lg md:px-3 md:py-2',
            active
                ? 'bg-foreground text-background md:bg-secondary md:text-foreground md:font-medium'
                : 'bg-secondary/60 text-muted-foreground hover:text-foreground md:bg-transparent md:hover:bg-secondary/50',
        )

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="mx-auto max-w-4xl px-4 sm:px-6 py-20"
        >
            <div className="mb-12 flex items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight mb-2">手记</h1>
                    <p className="text-sm text-muted-foreground/70">
                        记录日常的碎片与灵感
                    </p>
                </div>
                {isAdmin && (
                    <Link
                        to="/editor?type=note"
                        className={cn(
                            buttonVariants({ variant: 'outline', size: 'sm' }),
                            'rounded-full gap-1.5 shrink-0',
                        )}
                    >
                        <PenLine className="h-3.5 w-3.5" />
                        写手记
                    </Link>
                )}
            </div>

            <div className="md:grid md:grid-cols-[168px_1fr] md:gap-12">
                {/* Category rail */}
                <aside className="mb-8 md:mb-0">
                    <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:sticky md:top-24 md:mx-0 md:flex-col md:gap-0.5 md:overflow-visible md:px-0">
                        <p className="hidden md:block px-3 pb-2 text-xs tracking-wider text-muted-foreground/50">
                            分类
                        </p>
                        <button onClick={() => selectCategory('')} className={railItem(!categoryFilter)}>
                            <span>全部</span>
                            <span className="text-xs tabular-nums opacity-60">{allTotal}</span>
                        </button>
                        {visibleCategories.map((cat) => (
                            <button
                                key={cat.id}
                                onClick={() => selectCategory(cat.slug)}
                                className={railItem(categoryFilter === cat.slug)}
                                title={cat.description || undefined}
                            >
                                <span className="truncate">{cat.name}</span>
                                <span className="text-xs tabular-nums opacity-60">{cat.article_count}</span>
                            </button>
                        ))}
                    </nav>
                </aside>

                <section className="min-w-0">
                    {activeCategory && (
                        <div className="mb-2 border-b border-border/40 pb-6">
                            <h2 className="text-lg font-semibold tracking-tight">{activeCategory.name}</h2>
                            {activeCategory.description && (
                                <p className="mt-1 text-sm text-muted-foreground/70">{activeCategory.description}</p>
                            )}
                        </div>
                    )}

                    {loading ? (
                        <div className="space-y-12 pt-8">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="animate-pulse">
                                    <div className="h-3 w-24 rounded bg-muted mb-3" />
                                    <div className="h-5 w-3/4 rounded bg-muted mb-3" />
                                    <div className="h-3 w-full rounded bg-muted" />
                                </div>
                            ))}
                        </div>
                    ) : notes.length === 0 ? (
                        <div className="flex flex-col items-center py-20 text-center">
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary/60 mb-6">
                                <PenLine className="h-7 w-7 text-muted-foreground/40" />
                            </div>
                            <p className="text-muted-foreground/60 text-sm">
                                {activeCategory ? '这个分类下还没有手记' : '暂无手记'}
                            </p>
                            <p className="text-muted-foreground/40 text-xs mt-1">这里将展示日常随笔与碎片记录</p>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-0">
                                {notes.map((note, i) => (
                                    <ArticleCard
                                        key={note.id}
                                        article={note}
                                        index={i}
                                        showCategory={!categoryFilter}
                                    />
                                ))}
                            </div>

                            <Pagination
                                page={page}
                                total={total}
                                pageSize={10}
                                onChange={(p) => {
                                    const params = new URLSearchParams(searchParams)
                                    params.set('page', String(p))
                                    setSearchParams(params)
                                }}
                            />
                        </>
                    )}
                </section>
            </div>
        </motion.div>
    )
}
