"use client"

import { useMemo, useState } from "react"
import {
  ArrowDown,
  ArrowDownRight,
  ArrowRight,
  Brush,
  Check,
  CircleMinus,
  CirclePlus,
  Droplets,
  HeartPulse,
  House,
  Info,
  PackageCheck,
  Rabbit,
  Scale,
  Search,
  ShoppingBasket,
  Trash2,
  Wheat,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

type StoreCategory = "Feed" | "Housing" | "Care" | "Equipment"

interface Product {
  id: string
  name: string
  category: StoreCategory
  description: string
  price: number
  icon: LucideIcon
  artwork: string
  detail: string
  packSize: string
  idealFor: string
  highlights: string[]
}

interface CartItem {
  productId: string
  quantity: number
}

const products: Product[] = [
  {
    id: "balanced-pellets",
    name: "Daily balance pellets",
    category: "Feed",
    description: "A steady everyday feed for growing and adult rabbits.",
    price: 1450,
    icon: Wheat,
    artwork: "bg-secondary",
    detail: "01 / feed",
    packSize: "2 kg bag",
    idealFor: "Everyday feeding for adult rabbits",
    highlights: ["Pellet-based daily feed", "Store in a cool, dry place", "Introduce gradually"],
  },
  {
    id: "hay-bundle",
    name: "Timothy hay bundle",
    category: "Feed",
    description: "Long-stem fibre for a simple, hay-first routine.",
    price: 980,
    icon: Wheat,
    artwork: "bg-accent/10",
    detail: "02 / forage",
    packSize: "1 kg bundle",
    idealFor: "Daily forage and enrichment",
    highlights: ["Long-stem hay", "Keep hay available throughout the day", "Store away from moisture"],
  },
  {
    id: "water-bottle",
    name: "Easy-fill water bottle",
    category: "Housing",
    description: "A clear, refillable bottle with a sturdy cage hook.",
    price: 720,
    icon: Droplets,
    artwork: "bg-primary/10",
    detail: "03 / housing",
    packSize: "600 ml",
    idealFor: "Daily access to clean drinking water",
    highlights: ["Refillable bottle", "Cage-mounted hook", "Rinse before first use"],
  },
  {
    id: "nest-box",
    name: "Quiet corner nest box",
    category: "Housing",
    description: "A sheltered resting space sized for a small hutch.",
    price: 2450,
    icon: House,
    artwork: "bg-secondary",
    detail: "04 / housing",
    packSize: "Compact size",
    idealFor: "Resting and nesting in a sheltered corner",
    highlights: ["Enclosed resting area", "Wipe-clean surface", "Check fit against your hutch"],
  },
  {
    id: "care-kit",
    name: "Everyday care kit",
    category: "Care",
    description: "A grooming brush and nail-care essentials in one set.",
    price: 1890,
    icon: Brush,
    artwork: "bg-accent/10",
    detail: "05 / care",
    packSize: "3-piece set",
    idealFor: "Routine grooming and handling",
    highlights: ["Soft grooming brush", "Nail-care tool", "Keep tools clean between uses"],
  },
  {
    id: "first-aid-kit",
    name: "Farm first-aid pouch",
    category: "Care",
    description: "A handy pouch for keeping routine care supplies together.",
    price: 1250,
    icon: HeartPulse,
    artwork: "bg-primary/10",
    detail: "06 / care",
    packSize: "1 pouch",
    idealFor: "Keeping routine care supplies together",
    highlights: ["Reusable storage pouch", "Organizes small care items", "Not a substitute for veterinary advice"],
  },
  {
    id: "weighing-scale",
    name: "Compact weighing scale",
    category: "Equipment",
    description: "A simple way to keep regular weight checks on track.",
    price: 3200,
    icon: Scale,
    artwork: "bg-secondary",
    detail: "07 / equipment",
    packSize: "Compact platform",
    idealFor: "Regular rabbit weight checks",
    highlights: ["Easy-to-read display", "Use on a stable, level surface", "Clean and dry after use"],
  },
  {
    id: "feed-scoop",
    name: "Daily feed scoop",
    category: "Equipment",
    description: "A lightweight scoop for measured, tidy feed servings.",
    price: 450,
    icon: PackageCheck,
    artwork: "bg-accent/10",
    detail: "08 / equipment",
    packSize: "1 scoop",
    idealFor: "Measuring dry feed portions",
    highlights: ["Lightweight design", "Rinse and dry after use", "Adjust portions to your feeding plan"],
  },
]

const categories = ["All essentials", "Feed", "Housing", "Care", "Equipment"] as const
type CategoryFilter = (typeof categories)[number]

const kes = new Intl.NumberFormat("en-KE", {
  style: "currency",
  currency: "KES",
  maximumFractionDigits: 0,
})

export function Storefront() {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<CategoryFilter>("All essentials")
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [cartOpen, setCartOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [announcement, setAnnouncement] = useState("")
  const basketCount = useMemo(
    () => cartItems.reduce((count, item) => count + item.quantity, 0),
    [cartItems]
  )
  const subtotal = useMemo(
    () =>
      cartItems.reduce((total, item) => {
        const product = products.find((candidate) => candidate.id === item.productId)
        return total + (product?.price ?? 0) * item.quantity
      }, 0),
    [cartItems]
  )

  const filteredProducts = useMemo(() => {
    const searchTerm = query.trim().toLocaleLowerCase()

    return products.filter((product) => {
      const matchesCategory = category === "All essentials" || product.category === category
      const matchesQuery =
        !searchTerm ||
        `${product.name} ${product.category} ${product.description}`
          .toLocaleLowerCase()
          .includes(searchTerm)
      return matchesCategory && matchesQuery
    })
  }, [category, query])

  function addToBasket(product: Product) {
    setCartItems((current) => {
      const existing = current.find((item) => item.productId === product.id)
      if (existing) {
        return current.map((item) =>
          item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      }
      return [...current, { productId: product.id, quantity: 1 }]
    })
    setAnnouncement(`${product.name} added to your basket.`)
  }

  function updateQuantity(productId: string, delta: number) {
    setCartItems((current) =>
      current
        .map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  function removeFromCart(productId: string) {
    setCartItems((current) => current.filter((item) => item.productId !== productId))
  }

  return (
    <Sheet open={cartOpen} onOpenChange={setCartOpen}>
      <div className="page-container page-section">
      <section className="surface-card overflow-hidden bg-surface-soft">
        <div className="grid items-center gap-8 px-5 py-8 sm:px-8 sm:py-10 xl:grid-cols-[1.2fr_0.8fr] xl:gap-12 xl:px-12 xl:py-14">
          <div className="max-w-2xl">
            <p className="eyebrow flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              The SunguraSmart farm shop
            </p>
            <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-foreground sm:text-5xl">
              Good care starts with the everyday.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Browse a considered collection of feed, hutch essentials and practical tools for
              your farm.
            </p>
            <div className="mt-7 flex flex-col gap-3 xl:flex-row">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">Search farm essentials</span>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search farm essentials"
                  className="h-12 rounded-lg border-border bg-card pl-10 text-sm"
                />
              </label>
              <Button asChild size="lg" className="h-12 w-full xl:w-auto">
                <Link href="#catalog">
                  Browse essentials
                  <ArrowDownRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="relative hidden min-h-64 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-card/70 xl:flex"
          >
            <div className="absolute -right-10 -top-14 size-56 rounded-full bg-primary/10" />
            <div className="absolute -bottom-16 -left-8 size-52 rounded-full bg-accent/10" />
            <div className="relative flex size-48 items-center justify-center rounded-full border border-dashed border-border">
              <div className="flex size-36 items-center justify-center rounded-full bg-secondary text-primary">
                <Rabbit className="size-20 stroke-[1.2]" />
              </div>
              <span className="absolute -right-7 top-8 rounded-full border border-border bg-card px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                care / daily
              </span>
              <span className="absolute -bottom-2 left-0 rounded-full border border-border bg-card px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                feed / forage
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:px-5">
        <p className="text-sm text-muted-foreground">
          A preview collection — ordering and availability are not connected yet.
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => setCartOpen(true)}
          aria-label={`Open basket, ${basketCount} ${basketCount === 1 ? "item" : "items"}`}
          className="rounded-full"
        >
          <ShoppingBasket aria-hidden="true" className="size-4 text-primary" />
          Basket <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">{basketCount}</span>
        </Button>
      </div>

      <section id="catalog" className="scroll-mt-8 pt-10 sm:pt-14">
        <div className="flex flex-col gap-5 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">The essentials shelf</p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              Shop farm essentials
            </h2>
          </div>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {filteredProducts.length} {filteredProducts.length === 1 ? "item" : "items"}
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter products by category"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 py-5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {categories.map((item) => (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={category === item ? "default" : "outline"}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
              className="min-h-9 shrink-0 rounded-full px-4"
            >
              {item}
            </Button>
          ))}
        </div>

        {filteredProducts.length > 0 ? (
          <div className="responsive-product-grid">
            {filteredProducts.map((product) => (
              <article key={product.id} className="group flex min-w-0 flex-col">
                <div
                  className={cn(
                    "relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-border",
                    product.artwork
                  )}
                >
                  <div className="absolute inset-3 rounded-lg border border-border/70" />
                  <div className="absolute -right-8 -top-8 size-32 rounded-full bg-card/40 transition-transform duration-300 group-hover:scale-110" />
                  <div className="relative flex size-24 items-center justify-center rounded-full border border-border/70 bg-card/80 text-primary shadow-sm transition-transform duration-300 group-hover:-translate-y-1">
                    <product.icon aria-hidden="true" className="size-11 stroke-[1.35]" />
                  </div>
                  <span className="absolute left-5 top-5 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                    {product.detail}
                  </span>
                  <span className="absolute bottom-5 right-5 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                    SS / {product.id.slice(0, 2).toUpperCase()}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-3 px-0.5 pb-2 pt-4">
                  <div className="min-h-20">
                    <p className="eyebrow text-[10px]">{product.category}</p>
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      className="mt-1.5 text-left font-display text-base font-semibold leading-snug text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {product.name}
                    </button>
                    <p className="mt-1.5 text-sm leading-5 text-muted-foreground">
                      {product.description}
                    </p>
                    <Button
                      type="button"
                      variant="link"
                      size="xs"
                      onClick={() => setSelectedProduct(product)}
                      className="mt-1 h-auto px-0 py-0 text-xs"
                    >
                      View details
                      <Info aria-hidden="true" />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                    <p className="text-sm font-semibold tabular-nums text-foreground">
                      {kes.format(product.price)}
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => addToBasket(product)}
                      aria-label={`Add ${product.name} to basket`}
                      className="rounded-full"
                    >
                      Add
                      <ArrowRight aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="surface-card flex flex-col items-center px-5 py-14 text-center">
            <Search aria-hidden="true" className="size-6 text-muted-foreground" />
            <h3 className="mt-4 font-display text-lg font-semibold">No matching essentials</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different search or browse all categories.
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-5"
              onClick={() => {
                setQuery("")
                setCategory("All essentials")
              }}
            >
              Clear filters
            </Button>
          </div>
        )}
      </section>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      </div>

      <SheetContent className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border p-6 pr-14 text-left">
          <SheetTitle className="flex items-center gap-2 font-display text-xl">
            <ShoppingBasket aria-hidden="true" className="size-5 text-primary" />
            Your basket
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium">
              {basketCount}
            </span>
          </SheetTitle>
          <SheetDescription>
            Review your selected farm essentials. This preview does not submit an order.
          </SheetDescription>
        </SheetHeader>

        {cartItems.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
              <ShoppingBasket aria-hidden="true" className="size-6" />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold">Your basket is empty</h3>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Add an item from the essentials shelf and it will appear here.
            </p>
            <Button className="mt-5" onClick={() => setCartOpen(false)}>
              Continue browsing
              <ArrowDown aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {cartItems.map((item) => {
                const product = products.find((candidate) => candidate.id === item.productId)
                if (!product) return null
                const ProductIcon = product.icon

                return (
                  <article
                    key={product.id}
                    className="flex gap-3 border-b border-border pb-4 last:border-b-0"
                  >
                    <div
                      className={cn(
                        "flex size-20 shrink-0 items-center justify-center rounded-lg border border-border",
                        product.artwork
                      )}
                    >
                      <ProductIcon aria-hidden="true" className="size-8 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="eyebrow text-[10px]">{product.category}</p>
                          <h3 className="mt-1 font-medium leading-snug">{product.name}</h3>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Remove ${product.name} from basket`}
                          onClick={() => removeFromCart(product.id)}
                        >
                          <Trash2 aria-hidden="true" />
                        </Button>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            aria-label={`Decrease ${product.name} quantity`}
                            onClick={() => updateQuantity(product.id, -1)}
                          >
                            <CircleMinus aria-hidden="true" />
                          </Button>
                          <span className="w-7 text-center text-sm tabular-nums" aria-label={`Quantity ${item.quantity}`}>
                            {item.quantity}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            aria-label={`Increase ${product.name} quantity`}
                            onClick={() => updateQuantity(product.id, 1)}
                          >
                            <CirclePlus aria-hidden="true" />
                          </Button>
                        </div>
                        <p className="text-sm font-semibold tabular-nums">
                          {kes.format(product.price * item.quantity)}
                        </p>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            <div className="space-y-4 border-t border-border bg-surface-soft p-5">
              <div className="flex items-center justify-between font-semibold">
                <span>Subtotal</span>
                <span className="tabular-nums">{kes.format(subtotal)}</span>
              </div>
              <p className="text-xs leading-5 text-muted-foreground">
                Delivery and final pricing are not calculated in this preview.
              </p>
              <Button type="button" className="w-full" disabled>
                Checkout coming soon
              </Button>
              <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                <Check aria-hidden="true" className="size-3.5 text-primary" />
                Basket stays available while you browse this page
              </p>
            </div>
          </>
        )}
      </SheetContent>

      <Dialog
        open={selectedProduct !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedProduct(null)
        }}
      >
        {selectedProduct && (
          <ProductDetails
            product={selectedProduct}
            onAdd={() => {
              addToBasket(selectedProduct)
              setSelectedProduct(null)
            }}
          />
        )}
      </Dialog>
    </Sheet>
  )
}

function ProductDetails({
  product,
  onAdd,
}: {
  product: Product
  onAdd: () => void
}) {
  const ProductIcon = product.icon

  return (
    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
      <DialogHeader>
        <p className="eyebrow">{product.category} / farm essentials</p>
        <DialogTitle className="font-display text-xl">{product.name}</DialogTitle>
        <DialogDescription>{product.description}</DialogDescription>
      </DialogHeader>

      <div className="grid gap-5 py-2 sm:grid-cols-[0.8fr_1.2fr]">
        <div
          className={cn(
            "flex aspect-square items-center justify-center rounded-xl border border-border",
            product.artwork
          )}
        >
          <div className="flex size-24 items-center justify-center rounded-full border border-border bg-card/80 text-primary shadow-sm">
            <ProductIcon aria-hidden="true" className="size-12 stroke-[1.3]" />
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <p className="eyebrow text-[10px]">Pack / format</p>
            <p className="mt-1 text-sm font-medium">{product.packSize}</p>
          </div>
          <div>
            <p className="eyebrow text-[10px]">Ideal for</p>
            <p className="mt-1 text-sm leading-5">{product.idealFor}</p>
          </div>
          <div>
            <p className="eyebrow text-[10px]">Product notes</p>
            <ul className="mt-2 space-y-2">
              {product.highlights.map((highlight) => (
                <li key={highlight} className="flex gap-2 text-sm leading-5 text-muted-foreground">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                  {highlight}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-lg font-semibold tabular-nums">{kes.format(product.price)}</p>
        <Button onClick={onAdd}>
          <ShoppingBasket aria-hidden="true" />
          Add to basket
        </Button>
      </div>
    </DialogContent>
  )
}
