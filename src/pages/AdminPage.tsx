import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Lock,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  Upload,
  Pencil,
  X,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import {
  CategoryRecord,
  CatalogRecord,
  ColorRecord,
  DesignRecord,
  slugifyValue,
} from '../types/catalog';
import {
  Product,
  ProductVariant,
  ProductMeasurementUnit,
  formatRs,
  getProductMeasurementUnit,
} from '../data/catalog';
import { getCategoryStructureMeta } from '../lib/categoryMeta';
import { safeImageUrl } from '../lib/urlSafety';
import { PageMeta } from '../components/PageMeta';
import { Breadcrumbs } from '../components/Breadcrumbs';

const ALLOWED_UPLOAD_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

type AdminTab = 'featured' | 'catalogs' | 'categories' | 'colors' | 'designs';

const TAB_OPTIONS: { id: AdminTab; label: string }[] = [
  { id: 'featured', label: 'Featured Products' },
  { id: 'catalogs', label: 'Catalogs & Furniture' },
  { id: 'categories', label: 'Categories' },
  { id: 'colors', label: 'Color Swatches' },
  { id: 'designs', label: 'Designs' },
];

export function AdminPage() {
  const [authReady, setAuthReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [previewToken, setPreviewToken] = useState<string | null>(null);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [totpRequired, setTotpRequired] = useState(false);
  const [authMode, setAuthMode] = useState<'database' | 'passcode'>('passcode');

  // Auth inputs
  const [adminEmail, setAdminEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Data state
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [catalogs, setCatalogs] = useState<CatalogRecord[]>([]);
  const [colors, setColors] = useState<ColorRecord[]>([]);
  const [designs, setDesigns] = useState<DesignRecord[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [activeTab, setActiveTab] = useState<AdminTab>('featured');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Featured product editor state
  const [editingFeaturedId, setEditingFeaturedId] = useState<string | null>(null);
  const [featName, setFeatName] = useState('');
  const [featCategoryLabel, setFeatCategoryLabel] = useState('');
  const [featFilterGroup, setFeatFilterGroup] =
    useState<Product['filterGroup']>('Furniture');
  const [featMeasurementUnit, setFeatMeasurementUnit] =
    useState<ProductMeasurementUnit>('quantity');
  const [featActionType, setFeatActionType] = useState<'add' | 'options'>('add');
  const [featDescription, setFeatDescription] = useState('');
  const [featMaterial, setFeatMaterial] = useState('');
  const [featDimensions, setFeatDimensions] = useState('');
  const [featPrice, setFeatPrice] = useState('');
  const [featOriginalPrice, setFeatOriginalPrice] = useState('');
  const [featOnSale, setFeatOnSale] = useState(false);
  const [featRating, setFeatRating] = useState('0');
  const [featImage, setFeatImage] = useState('');
  const [featVariants, setFeatVariants] = useState<ProductVariant[]>([]);
  const [savingFeatured, setSavingFeatured] = useState(false);

  // Category form state (create or edit)
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catCoverImage, setCatCoverImage] = useState('/assets/images/cat-furniture.webp');
  const [catComingSoon, setCatComingSoon] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);

  // Catalog / Furniture form state (create or edit)
  const [editingCatalogId, setEditingCatalogId] = useState<string | null>(null);
  const [confirmDeleteCatalogId, setConfirmDeleteCatalogId] = useState<string | null>(null);
  const [newCatalogCatId, setNewCatalogCatId] = useState('');
  const [newCatalogName, setNewCatalogName] = useState('');
  const [newCatalogFabricType, setNewCatalogFabricType] = useState('');
  const [newCatalogComposition, setNewCatalogComposition] = useState('');
  const [newCatalogWidth, setNewCatalogWidth] = useState('54 inches (137 cm)');
  const [newCatalogUseCases, setNewCatalogUseCases] = useState('upholstery, curtains');
  const [newCatalogCoverImage, setNewCatalogCoverImage] = useState(
    '/assets/images/hero-arch.webp'
  );
  const [newCatalogFeatured, setNewCatalogFeatured] = useState(true);
  const [newCatalogDesc, setNewCatalogDesc] = useState('');
  const [savingCatalog, setSavingCatalog] = useState(false);

  // Color swatch form state
  const [newColorCatalogId, setNewColorCatalogId] = useState('');
  const [newColorName, setNewColorName] = useState('');
  const [newColorFamily, setNewColorFamily] = useState('neutrals');
  const [newColorHex, setNewColorHex] = useState('#C4A58B');

  // Design variation form state
  const [newDesignColorId, setNewDesignColorId] = useState('');
  const [newDesignNumber, setNewDesignNumber] = useState('1');
  const [newDesignCode, setNewDesignCode] = useState('');
  const [newDesignImageUrl, setNewDesignImageUrl] = useState('');
  const [newDesignThumbUrl, setNewDesignThumbUrl] = useState('');
  const [uploadingTarget, setUploadingTarget] = useState<string | null>(null);

  const selectedCatalogCategory = useMemo(
    () => categories.find((c) => c.id === newCatalogCatId) ?? null,
    [categories, newCatalogCatId]
  );
  const activeCatalogMeta = useMemo(
    () => getCategoryStructureMeta(selectedCatalogCategory?.slug),
    [selectedCatalogCategory?.slug]
  );

  // Only swatch-enabled categories (Furnishing Fabrics, Home Textile) accept fabric color swatches
  const swatchCatalogs = useMemo(() => {
    const catById = new Map(categories.map((c) => [c.id, c]));
    return catalogs.filter((catlog) => {
      const cat = catById.get(catlog.category_id);
      return getCategoryStructureMeta(cat?.slug).hasCatalogSwatches;
    });
  }, [categories, catalogs]);

  const notify = (msg: string) => {
    setErrorMsg('');
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg((prev) => (prev === msg ? '' : prev)), 3600);
  };

  const notifyError = (msg: string) => {
    setStatusMsg('');
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg((prev) => (prev === msg ? '' : prev)), 4500);
  };

  const loadAllData = useCallback(
    async (tokenOverride?: string | null) => {
      const tk = tokenOverride ?? previewToken;
      const headers: Record<string, string> = {
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (tk) headers.Authorization = `Bearer ${tk}`;

      const res = await fetch('/api/admin/all', {
        credentials: 'include',
        headers,
      });
      if (!res.ok) return;
      const data = await res.json();
      const cats: CategoryRecord[] = data.categories || [];
      const catlogs: CatalogRecord[] = data.catalogs || [];
      const cols: ColorRecord[] = data.colors || [];

      setCategories(cats);
      setCatalogs(catlogs);
      setColors(cols);
      setDesigns(data.designs || []);
      setFeaturedProducts(data.featuredProducts || []);

      if (cats[0]) {
        setNewCatalogCatId((prev) => prev || cats[0].id);
      }
      const firstSwatchCatalog = catlogs.find((c) => {
        const parent = cats.find((cat) => cat.id === c.category_id);
        return getCategoryStructureMeta(parent?.slug).hasCatalogSwatches;
      });
      if (firstSwatchCatalog) {
        setNewColorCatalogId((prev) => prev || firstSwatchCatalog.id);
      }
      if (cols[0]) {
        setNewDesignColorId((prev) => prev || cols[0].id);
      }
    },
    [previewToken]
  );

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/status', { credentials: 'include' }).then((r) => r.json()),
      fetch('/api/admin/session', { credentials: 'include' }),
    ])
      .then(async ([statusData, sessionRes]) => {
        setNeedsSetup(Boolean(statusData.needsFirstRunSetup));
        setTotpRequired(Boolean(statusData.totpRequired));
        setAuthMode(statusData.authMode === 'database' ? 'database' : 'passcode');
        if (sessionRes.ok) {
          setAuthenticated(true);
          await loadAllData();
        }
        setAuthReady(true);
      })
      .catch(() => setAuthReady(true));
  }, [loadAllData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          ...(authMode === 'database' && !needsSetup
            ? { email: adminEmail.trim() }
            : {}),
          passcode: password,
          ...(totpCode.trim() ? { totpCode: totpCode.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.totpRequired) setTotpRequired(true);
        setAuthError(data.error || 'Authentication failed.');
      } else {
        setPreviewToken(data.token ?? null);
        setNeedsSetup(false);
        setAuthenticated(true);
        setAdminEmail('');
        setPassword('');
        setTotpCode('');
        await loadAllData(data.token ?? null);
      }
    } catch {
      setAuthError('Unable to verify credentials right now.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    }).catch(() => {});
    setPreviewToken(null);
    setAuthenticated(false);
  };

  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    };
    if (previewToken) {
      headers.Authorization = `Bearer ${previewToken}`;
    }
    return headers;
  };

  const uploadAdminImage = async (
    file: File,
    targetKey: string,
    onSuccess: (imageUrl: string, thumbnailUrl: string) => void
  ) => {
    if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
      notifyError('Only JPG, PNG, and WebP images are allowed.');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      notifyError('Image exceeds the 10 MB size limit.');
      return;
    }

    setUploadingTarget(targetKey);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Read failed'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        credentials: 'include',
        headers: await getAuthHeaders(),
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          dataBase64: base64,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notifyError(data.error || 'Image upload failed.');
        return;
      }
      onSuccess(data.imageUrl, data.thumbnailUrl);
      notify('Image validated & converted to WebP.');
    } catch {
      notifyError('Image upload failed.');
    } finally {
      setUploadingTarget(null);
    }
  };

  // --- Featured Product Handlers ---
  const startEditFeatured = (prod: Product) => {
    setEditingFeaturedId(prod.id);
    setFeatName(prod.name);
    setFeatCategoryLabel(prod.category);
    setFeatFilterGroup(prod.filterGroup);
    setFeatMeasurementUnit(getProductMeasurementUnit(prod));
    setFeatActionType(prod.actionType);
    setFeatDescription(prod.description);
    setFeatMaterial(prod.material);
    setFeatDimensions(prod.dimensions);
    setFeatPrice(prod.price !== undefined ? String(prod.price) : '');
    setFeatOriginalPrice(
      prod.originalPrice !== undefined ? String(prod.originalPrice) : ''
    );
    setFeatOnSale(Boolean(prod.onSale));
    setFeatRating(String(prod.rating ?? 0));
    setFeatImage(prod.image);
    setFeatVariants(prod.variants ? prod.variants.map((v) => ({ ...v })) : []);
  };

  const resetFeaturedEditor = () => {
    setEditingFeaturedId(null);
    setFeatVariants([]);
  };

  const handleSaveFeatured = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFeaturedId) return;

    const trimmedDesc = featDescription.trim();
    if (!trimmedDesc) {
      notifyError('Product description cannot be empty.');
      return;
    }

    const parsedPrice = featPrice.trim() ? Number(featPrice) : null;
    const parsedOrig = featOriginalPrice.trim() ? Number(featOriginalPrice) : null;
    if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      notifyError('Please enter a valid non-negative price.');
      return;
    }
    if (parsedOrig !== null && (!Number.isFinite(parsedOrig) || parsedOrig < 0)) {
      notifyError('Please enter a valid non-negative original price.');
      return;
    }

    let nextPriceRange: { min: number; max: number } | null = null;
    if (featVariants.length > 0) {
      const prices = featVariants
        .map((v) => Number(v.price))
        .filter((n) => Number.isFinite(n) && n >= 0);
      if (prices.length > 0) {
        nextPriceRange = {
          min: Math.min(...prices),
          max: Math.max(...prices),
        };
      }
    }

    const payload = {
      name: featName.trim(),
      category: featCategoryLabel.trim(),
      filterGroup: featFilterGroup,
      measurementUnit: featMeasurementUnit,
      actionType: featActionType,
      description: trimmedDesc,
      material: featMaterial.trim(),
      dimensions: featDimensions.trim(),
      price: parsedPrice,
      originalPrice: parsedOrig,
      priceRange: nextPriceRange,
      onSale: featOnSale,
      rating: Number(featRating) || 0,
      image: featImage.trim(),
      ...(featVariants.length > 0
        ? {
            variants: featVariants.map((v) => ({
              id: v.id,
              label: v.label.trim(),
              finish: v.finish.trim(),
              price: Number(v.price) || 0,
            })),
          }
        : {}),
    };

    setSavingFeatured(true);
    try {
      const res = await fetch(
        `/api/admin/featured-products/${encodeURIComponent(editingFeaturedId)}`,
        {
          method: 'PUT',
          credentials: 'include',
          headers: await getAuthHeaders(),
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notifyError(data.error || 'Unable to update featured product.');
        return;
      }
      notify(`Updated "${payload.name}" across Homepage & Quick View.`);
      resetFeaturedEditor();
      await loadAllData();
    } catch {
      notifyError('Unable to save featured product changes.');
    } finally {
      setSavingFeatured(false);
    }
  };

  // --- Category Create / Edit Handlers ---
  const startEditCategory = (cat: CategoryRecord) => {
    setEditingCategoryId(cat.id);
    setCatName(cat.name);
    setCatDesc(cat.description);
    setCatCoverImage(cat.cover_image);
    setCatComingSoon(cat.is_coming_soon);
  };

  const resetCategoryForm = () => {
    setEditingCategoryId(null);
    setCatName('');
    setCatDesc('');
    setCatCoverImage('/assets/images/cat-furniture.webp');
    setCatComingSoon(false);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCategory(true);
    try {
      if (editingCategoryId) {
        const res = await fetch(
          `/api/admin/categories/${encodeURIComponent(editingCategoryId)}`,
          {
            method: 'PUT',
            credentials: 'include',
            headers: await getAuthHeaders(),
            body: JSON.stringify({
              name: catName.trim(),
              description: catDesc.trim(),
              cover_image: catCoverImage.trim(),
              is_coming_soon: catComingSoon,
            }),
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          notifyError(data.error || 'Unable to update category.');
          return;
        }
        notify('Category updated.');
        resetCategoryForm();
        await loadAllData();
      } else {
        const res = await fetch('/api/admin/categories', {
          method: 'POST',
          credentials: 'include',
          headers: await getAuthHeaders(),
          body: JSON.stringify({
            name: catName.trim(),
            slug: slugifyValue(catName),
            description: catDesc.trim(),
             cover_image: catCoverImage.trim() || '/assets/images/cat-furniture.webp',
            is_active: true,
            is_coming_soon: catComingSoon,
            sort_order: categories.length + 1,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          notifyError(data.error || 'Unable to save category.');
          return;
        }
        notify('Category added.');
        resetCategoryForm();
        await loadAllData();
      }
    } finally {
      setSavingCategory(false);
    }
  };

  // --- Catalog / Furniture Create / Edit Handlers ---
  const handleSelectCatalogCategory = (categoryId: string) => {
    setNewCatalogCatId(categoryId);
    if (!editingCatalogId) {
      const cat = categories.find((c) => c.id === categoryId);
      const meta = getCategoryStructureMeta(cat?.slug);
      setNewCatalogWidth(
        meta.measurementMode === 'quantity'
          ? '210 cm W × 90 cm D × 80 cm H'
          : '54 inches (137 cm)'
      );
      setNewCatalogUseCases(
        meta.measurementMode === 'quantity'
          ? 'living room, custom upholstery'
          : 'upholstery, curtains'
      );
      setNewCatalogCoverImage(
        meta.measurementMode === 'quantity'
          ? '/assets/images/cat-furniture.webp'
          : '/assets/images/hero-arch.webp'
      );
    }
  };

  const startEditCatalog = (catlog: CatalogRecord) => {
    setEditingCatalogId(catlog.id);
    setNewCatalogCatId(catlog.category_id);
    setNewCatalogName(catlog.name);
    setNewCatalogFabricType(catlog.fabric_type);
    setNewCatalogComposition(catlog.composition);
    setNewCatalogWidth(catlog.width);
    setNewCatalogUseCases(catlog.use_cases.join(', '));
    setNewCatalogCoverImage(catlog.cover_image);
    setNewCatalogFeatured(catlog.is_featured);
    setNewCatalogDesc(catlog.description);
  };

  const resetCatalogForm = () => {
    setEditingCatalogId(null);
    setNewCatalogName('');
    setNewCatalogFabricType('');
    setNewCatalogComposition('');
    setNewCatalogDesc('');
    setNewCatalogWidth(
      activeCatalogMeta.measurementMode === 'quantity'
        ? '210 cm W × 90 cm D × 80 cm H'
        : '54 inches (137 cm)'
    );
    setNewCatalogUseCases(
      activeCatalogMeta.measurementMode === 'quantity'
        ? 'living room, custom upholstery'
        : 'upholstery, curtains'
    );
    setNewCatalogCoverImage(
      activeCatalogMeta.measurementMode === 'quantity'
        ? '/assets/images/cat-furniture.webp'
        : '/assets/images/hero-arch.webp'
    );
    setNewCatalogFeatured(true);
  };

  const handleSaveCatalog = async (e: React.FormEvent) => {
    e.preventDefault();
    const useCasesList = newCatalogUseCases
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    setSavingCatalog(true);
    try {
      if (editingCatalogId) {
        const res = await fetch(
          `/api/admin/catalogs/${encodeURIComponent(editingCatalogId)}`,
          {
            method: 'PUT',
            credentials: 'include',
            headers: await getAuthHeaders(),
            body: JSON.stringify({
              category_id: newCatalogCatId,
              name: newCatalogName.trim(),
              description: newCatalogDesc.trim(),
              fabric_type: newCatalogFabricType.trim(),
              composition: newCatalogComposition.trim(),
              width: newCatalogWidth.trim(),
              use_cases: useCasesList,
              cover_image: newCatalogCoverImage.trim(),
              is_featured: newCatalogFeatured,
            }),
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          notifyError(data.error || `Unable to update ${activeCatalogMeta.itemSingular.toLowerCase()}.`);
          return;
        }
        notify(`${activeCatalogMeta.itemSingular} updated.`);
        resetCatalogForm();
        await loadAllData();
      } else {
        const res = await fetch('/api/admin/catalogs', {
          method: 'POST',
          credentials: 'include',
          headers: await getAuthHeaders(),
          body: JSON.stringify({
            category_id: newCatalogCatId,
            name: newCatalogName.trim(),
            slug: slugifyValue(newCatalogName),
            description: newCatalogDesc.trim(),
            fabric_type: newCatalogFabricType.trim(),
            composition: newCatalogComposition.trim(),
            width: newCatalogWidth.trim(),
            use_cases: useCasesList,
             cover_image: newCatalogCoverImage.trim() || '/assets/images/hero-arch.webp',
            is_featured: newCatalogFeatured,
            sort_order: catalogs.length + 1,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          notifyError(data.error || `Unable to save ${activeCatalogMeta.itemSingular.toLowerCase()}.`);
          return;
        }
        notify(`${activeCatalogMeta.itemSingular} added.`);
        resetCatalogForm();
        await loadAllData();
      }
    } finally {
      setSavingCatalog(false);
    }
  };

  const handleDeleteCatalog = async (id: string) => {
    const res = await fetch(`/api/admin/catalogs/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: await getAuthHeaders(),
    });
    setConfirmDeleteCatalogId(null);
    if (!res.ok) {
      notifyError('Unable to delete item.');
      return;
    }
    if (editingCatalogId === id) resetCatalogForm();
    notify('Item deleted.');
    await loadAllData();
  };

  // --- Color Swatch & Design Handlers ---
  const handleCreateColor = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      catalog_id: newColorCatalogId,
      name: newColorName.trim(),
      color_family: newColorFamily,
      hex: newColorHex,
      sort_order: colors.length + 1,
    };

    const res = await fetch('/api/admin/colors', {
      method: 'POST',
      credentials: 'include',
      headers: await getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      notifyError(data.error || 'Unable to save color swatch.');
      return;
    }

    setNewColorName('');
    notify('Color swatch added.');
    await loadAllData();
  };

  const handleCreateDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    const dNum = Number(newDesignNumber);
    const trimmedUrl = newDesignImageUrl.trim();
    const trimmedThumb = newDesignThumbUrl.trim() || trimmedUrl;

    const payload = {
      color_id: newDesignColorId,
      design_number: dNum,
      design_code: newDesignCode.trim().toUpperCase(),
      image_url: trimmedUrl,
      thumbnail_url: trimmedThumb,
      sort_order: dNum,
    };

    const res = await fetch('/api/admin/designs', {
      method: 'POST',
      credentials: 'include',
      headers: await getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      notifyError(data.error || 'Unable to save design.');
      return;
    }

    setNewDesignCode('');
    setNewDesignImageUrl('');
    setNewDesignThumbUrl('');
    notify('Design added.');
    await loadAllData();
  };

  return (
    <div className="bg-white min-h-[75vh]">
      <PageMeta
        title="Admin Catalog Manager — Samar Tex"
        description="Manage Samar Tex featured products, furniture pieces, furnishing fabric catalogs, descriptions, color swatches, and designs."
      />

      <section className="bg-[#E4E1DC] py-10">
        <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Breadcrumbs items={[{ label: 'Admin' }]} />
            <h1 className="font-main-heading text-[28px] sm:text-[36px] text-[#3B2E26]">
              Product &amp; Catalog Management
            </h1>
            <p className="mt-1 text-[13.5px] text-[#5C534A]">
              Edit homepage featured products, furniture pieces (ordered by quantity), and
              furnishing fabric catalogs (measured by length × width).
            </p>
          </div>

          {authenticated && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 border border-[#B89476] bg-white text-[#2B241F] hover:bg-[#FAF6F1] text-[13px] font-medium px-4 py-2 rounded-[2px] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </section>

      <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 py-12">
        {!authReady ? (
          <div className="max-w-md mx-auto h-48 bg-[#F4F1EC] animate-pulse" />
        ) : !authenticated ? (
          <form
            onSubmit={handleLogin}
            className="max-w-md mx-auto border border-[#EAE3DB] bg-[#FAF8F5] p-7 space-y-4"
          >
            <div className="flex items-center gap-2.5 text-[#3B2E26]">
              <Lock className="w-5 h-5 text-[#B89476]" />
              <h2 className="text-[19px] font-bold">
                {needsSetup ? 'Set First-Run Admin Passcode' : 'Admin Sign In'}
              </h2>
            </div>

            <p className="text-[13px] text-[#5C534A] leading-relaxed">
              {needsSetup
                ? 'Choose an admin passcode (at least 6 characters) to unlock product & catalog management for this session.'
                : authMode === 'database'
                ? 'Sign in with your admin email, password, and 2FA code to manage featured items, categories, catalogs, furniture, and swatches.'
                : 'Enter the configured admin passcode to manage featured items, categories, catalogs, furniture, and swatches.'}
            </p>

            {authMode === 'database' && !needsSetup && (
              <div>
                <label className="block text-[12.5px] font-medium text-[#2B241F] mb-1">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  maxLength={190}
                  autoComplete="username"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full border border-[#DDD5CC] bg-white px-3.5 py-2.5 text-[14px]"
                />
              </div>
            )}

            <div>
              <label className="block text-[12.5px] font-medium text-[#2B241F] mb-1">
                {authMode === 'database' && !needsSetup ? 'Password' : 'Passcode'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                maxLength={128}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-[#DDD5CC] bg-white px-3.5 py-2.5 text-[14px]"
              />
            </div>

            {totpRequired && !needsSetup && (
              <div>
                <label className="block text-[12.5px] font-medium text-[#2B241F] mb-1">
                  2FA Verification Code (6 digits)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  required
                  placeholder="000000"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  className="w-full border border-[#DDD5CC] bg-white px-3.5 py-2.5 text-[14px] tracking-widest"
                />
              </div>
            )}

            {authError && (
              <p className="text-[13px] text-[#C83E2B] font-medium">{authError}</p>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="group w-full inline-flex items-center justify-center gap-2 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13.5px] font-medium py-3 rounded-[2px] cursor-pointer disabled:opacity-60"
            >
              <span>
                {authBusy
                  ? 'Verifying...'
                  : needsSetup
                  ? 'Claim Admin Access'
                  : 'Sign In'}
              </span>
              <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </button>
          </form>
        ) : (
          <div className="space-y-8">
            {statusMsg && (
              <div className="inline-flex items-center gap-2 bg-[#FAF6F1] border border-[#C4A58B] text-[#2B241F] px-4 py-2.5 text-[13.5px]">
                <CheckCircle2 className="w-4 h-4 text-[#B89476]" />
                <span>{statusMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="inline-flex items-center gap-2 bg-[#FFF4F2] border border-[#E5B4AC] text-[#A22D1C] px-4 py-2.5 text-[13.5px]">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-[#EAE3DB] pb-3">
              {TAB_OPTIONS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 text-[13.5px] font-medium rounded-[2px] cursor-pointer transition-colors ${
                    activeTab === tab.id
                      ? 'bg-[#2B241F] text-white'
                      : 'bg-[#F4F1EC] text-[#4E463F] hover:bg-[#EAE3DA]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* 1. FEATURED PRODUCTS TAB */}
            {activeTab === 'featured' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-5 border border-[#EAE3DB] p-6 bg-[#FAF8F5] h-fit">
                  {editingFeaturedId ? (
                    <form onSubmit={handleSaveFeatured} className="space-y-4">
                      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5DDD2]">
                        <h3 className="text-[17px] font-bold text-[#1F1B18]">
                          Edit Featured Product
                        </h3>
                        <button
                          type="button"
                          onClick={resetFeaturedEditor}
                          className="text-[12px] text-[#6D645C] hover:text-[#2B241F] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Cancel</span>
                        </button>
                      </div>

                      <div>
                        <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                          Product Name
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={featName}
                          onChange={(e) => setFeatName(e.target.value)}
                          className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                            Filter Group
                          </label>
                          <select
                            value={featFilterGroup}
                            onChange={(e) =>
                              setFeatFilterGroup(e.target.value as Product['filterGroup'])
                            }
                            className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                          >
                            <option value="Furniture">Furniture</option>
                            <option value="Home Textile">Home Textile</option>
                            <option value="Furnishing Fabrics">Furnishing Fabrics</option>
                            <option value="Home Decor">Home Decor</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                            Measurement Unit
                          </label>
                          <select
                            value={featMeasurementUnit}
                            onChange={(e) =>
                              setFeatMeasurementUnit(e.target.value as ProductMeasurementUnit)
                            }
                            className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                          >
                            <option value="quantity">Quantity (Pieces)</option>
                            <option value="length_width">Length × Width (Meters)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                          Category Subtitle
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          placeholder="e.g. Home Textile · Abstract"
                          value={featCategoryLabel}
                          onChange={(e) => setFeatCategoryLabel(e.target.value)}
                          className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                        />
                      </div>

                      <div>
                        <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                          Product Description (Homepage &amp; Quick View)
                        </label>
                        <textarea
                          rows={4}
                          required
                          maxLength={1500}
                          value={featDescription}
                          onChange={(e) => setFeatDescription(e.target.value)}
                          className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px] leading-relaxed"
                        />
                      </div>

                      <div>
                        <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                          {featMeasurementUnit === 'length_width'
                            ? 'Composition / Material'
                            : 'Frame & Upholstery'}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={200}
                          value={featMaterial}
                          onChange={(e) => setFeatMaterial(e.target.value)}
                          className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                        />
                      </div>

                      <div>
                        <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                          {featMeasurementUnit === 'length_width'
                            ? 'Standard Width / Size Spec'
                            : 'Overall Dimensions'}
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={160}
                          value={featDimensions}
                          onChange={(e) => setFeatDimensions(e.target.value)}
                          className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                        />
                      </div>

                      {featVariants.length > 0 ? (
                        <div className="space-y-2.5 border-t border-[#E5DDD2] pt-3">
                          <p className="text-[12px] font-semibold text-[#2B241F]">
                            Finish Variants &amp; Pricing (Rs)
                          </p>
                          {featVariants.map((variant, idx) => (
                            <div
                              key={variant.id}
                              className="grid grid-cols-1 sm:grid-cols-12 gap-2 bg-white border border-[#E5DDD2] p-2.5"
                            >
                              <input
                                type="text"
                                required
                                maxLength={120}
                                value={variant.label}
                                onChange={(e) =>
                                  setFeatVariants((prev) =>
                                    prev.map((v, i) =>
                                      i === idx ? { ...v, label: e.target.value } : v
                                    )
                                  )
                                }
                                placeholder="Variant label"
                                className="sm:col-span-5 border border-[#DDD5CC] px-2.5 py-1.5 text-[12.5px]"
                              />
                              <input
                                type="text"
                                required
                                maxLength={80}
                                value={variant.finish}
                                onChange={(e) =>
                                  setFeatVariants((prev) =>
                                    prev.map((v, i) =>
                                      i === idx ? { ...v, finish: e.target.value } : v
                                    )
                                  )
                                }
                                placeholder="Finish"
                                className="sm:col-span-4 border border-[#DDD5CC] px-2.5 py-1.5 text-[12.5px]"
                              />
                              <input
                                type="number"
                                min={0}
                                step="1"
                                required
                                value={variant.price}
                                onChange={(e) =>
                                  setFeatVariants((prev) =>
                                    prev.map((v, i) =>
                                      i === idx
                                        ? { ...v, price: Number(e.target.value) || 0 }
                                        : v
                                    )
                                  )
                                }
                                placeholder="Price"
                                className="sm:col-span-3 border border-[#DDD5CC] px-2.5 py-1.5 text-[12.5px] tabular-nums"
                              />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                              Price (Rs)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="1"
                              value={featPrice}
                              onChange={(e) => setFeatPrice(e.target.value)}
                              className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px] tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                              Original Price (Rs)
                            </label>
                            <input
                              type="number"
                              min={0}
                              step="1"
                              placeholder="Optional"
                              value={featOriginalPrice}
                              onChange={(e) => setFeatOriginalPrice(e.target.value)}
                              className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px] tabular-nums"
                            />
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3 items-center">
                        <div>
                          <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                            Star Rating (0–5)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={5}
                            value={featRating}
                            onChange={(e) => setFeatRating(e.target.value)}
                            className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                          />
                        </div>

                        <label className="flex items-center gap-2 text-[13px] text-[#2B241F] pt-5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={featOnSale}
                            onChange={(e) => setFeatOnSale(e.target.checked)}
                          />
                          <span>Show Sale Badge</span>
                        </label>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-[12px] font-semibold text-[#2B241F]">
                          Product Image URL
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={500}
                          value={featImage}
                          onChange={(e) => setFeatImage(e.target.value)}
                          className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13px]"
                        />
                        <label className="inline-flex items-center gap-2 border border-[#DDD5CC] bg-white hover:bg-[#FAF6F1] px-3.5 py-2 text-[12.5px] font-medium text-[#2B241F] cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#B89476]" />
                          <span>
                            {uploadingTarget === 'featured'
                              ? 'Converting to WebP...'
                              : 'Upload Replacement Image'}
                          </span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              e.target.value = '';
                              if (file) {
                                uploadAdminImage(file, 'featured', (url) => setFeatImage(url));
                              }
                            }}
                            className="sr-only"
                          />
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={savingFeatured}
                        className="group w-full inline-flex items-center justify-center gap-2 bg-[#2B241F] hover:bg-[#C4A58B] text-white hover:text-[#1F1B18] text-[13px] font-medium px-5 py-3 rounded-[2px] transition-colors cursor-pointer disabled:opacity-60"
                      >
                        <span>
                          {savingFeatured ? 'Saving Changes...' : 'Save Featured Product'}
                        </span>
                        <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-3 text-[#4E463F]">
                      <h3 className="text-[17px] font-bold text-[#1F1B18]">
                        Homepage Featured Products
                      </h3>
                      <p className="text-[13.5px] leading-relaxed">
                        Select <strong>Edit</strong> on any featured item to update its
                        description, material specifications, dimensions or bolt width,
                        measurement unit (<em>Length × Width</em> vs <em>Quantity</em>),
                        pricing, or photo.
                      </p>
                      <p className="text-[12.5px] text-[#7A7168]">
                        Changes immediately reflect on the Homepage Featured section, Quick
                        View modal, Cart Drawer, and Wishlist.
                      </p>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7 space-y-3.5">
                  {featuredProducts.map((prod) => {
                    const unit = getProductMeasurementUnit(prod);
                    const isEditing = editingFeaturedId === prod.id;
                    return (
                      <div
                        key={prod.id}
                        className={`border p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 transition-colors ${
                          isEditing
                            ? 'border-[#C4A58B] bg-[#FAF6F1]'
                            : 'border-[#EAE3DB] bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-4 min-w-0">
                          <img
                            src={safeImageUrl(prod.image)}
                            alt={prod.name}
                            className="w-20 h-20 object-cover bg-[#F4F1EC] shrink-0"
                          />
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-[16px] font-bold text-[#1F1B18]">
                                {prod.name}
                              </p>
                              <span className="text-[11px] uppercase tracking-[0.08em] text-[#7A5C42] font-semibold">
                                {prod.filterGroup} ·{' '}
                                {unit === 'length_width' ? 'Length × Width' : 'Qty (Pieces)'}
                              </span>
                            </div>
                            <p className="text-[13px] text-[#4E463F] line-clamp-2">
                              {prod.description}
                            </p>
                            <p className="text-[12px] text-[#7A7168] tabular-nums">
                              {prod.priceRange
                                ? `${formatRs(prod.priceRange.min)} – ${formatRs(prod.priceRange.max)}`
                                : prod.price !== undefined
                                ? formatRs(prod.price)
                                : ''}{' '}
                              · {prod.dimensions}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => startEditFeatured(prod)}
                          className="inline-flex items-center gap-1.5 border border-[#C4A58B] bg-white hover:bg-[#FAF6F1] text-[#2B241F] text-[12.5px] font-medium px-3.5 py-2 rounded-[2px] shrink-0 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. CATALOGS & FURNITURE PIECES TAB */}
            {activeTab === 'catalogs' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={handleSaveCatalog}
                  className="lg:col-span-5 border border-[#EAE3DB] p-6 space-y-3.5 bg-[#FAF8F5] h-fit"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[17px] font-bold text-[#1F1B18]">
                      {editingCatalogId
                        ? `Edit ${activeCatalogMeta.itemSingular}`
                        : `Add ${activeCatalogMeta.itemSingular}`}
                    </h3>
                    {editingCatalogId && (
                      <button
                        type="button"
                        onClick={resetCatalogForm}
                        className="text-[12px] text-[#6D645C] hover:text-[#2B241F] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Cancel Edit</span>
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                      Category
                    </label>
                    <select
                      value={newCatalogCatId}
                      onChange={(e) => handleSelectCatalogCategory(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({getCategoryStructureMeta(c.slug).measurementBadge})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                      {activeCatalogMeta.itemSingular} Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      placeholder={
                        activeCatalogMeta.hasCatalogSwatches
                          ? 'e.g. Royal Chenille'
                          : 'e.g. Sculpted Boucle Sofa Set'
                      }
                      value={newCatalogName}
                      onChange={(e) => setNewCatalogName(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                      {activeCatalogMeta.typeLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      placeholder={activeCatalogMeta.typePlaceholder}
                      value={newCatalogFabricType}
                      onChange={(e) => setNewCatalogFabricType(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                      {activeCatalogMeta.materialLabel}
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      placeholder={activeCatalogMeta.materialPlaceholder}
                      value={newCatalogComposition}
                      onChange={(e) => setNewCatalogComposition(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                      {activeCatalogMeta.sizeLabel}{' '}
                      <span className="font-normal text-[#7A7168]">
                        ({activeCatalogMeta.measurementBadge})
                      </span>
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      placeholder={activeCatalogMeta.sizePlaceholder}
                      value={newCatalogWidth}
                      onChange={(e) => setNewCatalogWidth(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                      {activeCatalogMeta.applicationsLabel} (comma separated)
                    </label>
                    <input
                      type="text"
                      maxLength={240}
                      placeholder={activeCatalogMeta.applicationsPlaceholder}
                      value={newCatalogUseCases}
                      onChange={(e) => setNewCatalogUseCases(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                      {activeCatalogMeta.itemSingular} Description
                    </label>
                    <textarea
                      rows={3}
                      required
                      maxLength={1500}
                      placeholder={activeCatalogMeta.descriptionPlaceholder}
                      value={newCatalogDesc}
                      onChange={(e) => setNewCatalogDesc(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px] leading-relaxed"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[12px] font-semibold text-[#2B241F]">
                      Cover Image URL
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={newCatalogCoverImage}
                      onChange={(e) => setNewCatalogCoverImage(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13px]"
                    />
                    <label className="inline-flex items-center gap-2 border border-[#DDD5CC] bg-white hover:bg-[#FAF6F1] px-3.5 py-2 text-[12.5px] font-medium text-[#2B241F] cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#B89476]" />
                      <span>
                        {uploadingTarget === 'catalog'
                          ? 'Converting to WebP...'
                          : 'Upload Cover Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            uploadAdminImage(file, 'catalog', (url) =>
                              setNewCatalogCoverImage(url)
                            );
                          }
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <label className="flex items-center gap-2 text-[13px] text-[#2B241F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newCatalogFeatured}
                      onChange={(e) => setNewCatalogFeatured(e.target.checked)}
                    />
                    <span>Show as Featured in Catalogs</span>
                  </label>

                  <button
                    type="submit"
                    disabled={savingCatalog}
                    className="group inline-flex items-center gap-1.5 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13px] font-medium px-5 py-2.5 rounded-[2px] cursor-pointer disabled:opacity-60"
                  >
                    {!editingCatalogId && <Plus className="w-4 h-4" />}
                    <span>
                      {savingCatalog
                        ? 'Saving...'
                        : editingCatalogId
                        ? `Update ${activeCatalogMeta.itemSingular}`
                        : `Save ${activeCatalogMeta.itemSingular}`}
                    </span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {catalogs.map((catlog) => {
                    const cat = categories.find((c) => c.id === catlog.category_id);
                    const meta = getCategoryStructureMeta(cat?.slug);
                    const count = colors.filter((c) => c.catalog_id === catlog.id).length;
                    const isEditing = editingCatalogId === catlog.id;
                    const isConfirmingDelete = confirmDeleteCatalogId === catlog.id;

                    return (
                      <div
                        key={catlog.id}
                        className={`border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          isEditing
                            ? 'border-[#C4A58B] bg-[#FAF6F1]'
                            : 'border-[#EAE3DB] bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <img
                            src={safeImageUrl(catlog.cover_image)}
                            alt={catlog.name}
                            className="w-16 h-16 object-cover bg-[#F4F1EC] shrink-0"
                          />
                          <div className="min-w-0 space-y-1">
                            <p className="text-[15px] font-bold text-[#1F1B18]">
                              {catlog.name}
                            </p>
                            <p className="text-[12px] text-[#7A5C42] font-medium">
                              {cat?.name} ·{' '}
                              {meta.hasCatalogSwatches
                                ? `${count} swatch colors · ${catlog.width}`
                                : `Qty (Pieces) · ${catlog.width}`}
                            </p>
                            <p className="text-[12.5px] text-[#5C534A] line-clamp-2">
                              {catlog.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditCatalog(catlog)}
                            className="inline-flex items-center gap-1 border border-[#DDD5CC] bg-white hover:bg-[#FAF6F1] text-[#2B241F] text-[12px] font-medium px-3 py-1.5 rounded-[2px] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {cat && (
                            <Link
                              to={`/catalogs/${cat.slug}/${catlog.slug}`}
                              className="text-[12.5px] font-semibold text-[#B89476] hover:underline px-1.5"
                            >
                              Open
                            </Link>
                          )}

                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteCatalog(catlog.id)}
                                className="bg-[#C83E2B] text-white text-[11.5px] font-medium px-2.5 py-1 rounded-[2px] cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCatalogId(null)}
                                className="text-[11.5px] text-[#6D645C] px-1.5 py-1 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCatalogId(catlog.id)}
                              aria-label={`Delete ${catlog.name}`}
                              className="p-1.5 text-[#8E8882] hover:text-[#D94B38] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. CATEGORIES TAB */}
            {activeTab === 'categories' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={handleSaveCategory}
                  className="lg:col-span-5 border border-[#EAE3DB] p-6 space-y-4 bg-[#FAF8F5] h-fit"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[17px] font-bold text-[#1F1B18]">
                      {editingCategoryId ? 'Edit Category' : 'Add Category'}
                    </h3>
                    {editingCategoryId && (
                      <button
                        type="button"
                        onClick={resetCategoryForm}
                        className="text-[12px] text-[#6D645C] hover:text-[#2B241F] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Cancel Edit</span>
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                      Category Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      placeholder="Category name"
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-[#2B241F] mb-1">
                      Category Description
                    </label>
                    <textarea
                      rows={4}
                      maxLength={600}
                      placeholder="Category description displayed on catalog overview and category banners"
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[12px] font-semibold text-[#2B241F]">
                      Cover Image URL
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={catCoverImage}
                      onChange={(e) => setCatCoverImage(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13px]"
                    />
                    <label className="inline-flex items-center gap-2 border border-[#DDD5CC] bg-white hover:bg-[#FAF6F1] px-3.5 py-2 text-[12.5px] font-medium text-[#2B241F] cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#B89476]" />
                      <span>
                        {uploadingTarget === 'category'
                          ? 'Converting to WebP...'
                          : 'Upload Cover Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            uploadAdminImage(file, 'category', (url) =>
                              setCatCoverImage(url)
                            );
                          }
                        }}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  <label className="flex items-center gap-2 text-[13px] text-[#2B241F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={catComingSoon}
                      onChange={(e) => setCatComingSoon(e.target.checked)}
                    />
                    <span>Mark as Coming Soon</span>
                  </label>

                  <button
                    type="submit"
                    disabled={savingCategory}
                    className="group inline-flex items-center gap-1.5 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13px] font-medium px-5 py-2.5 rounded-[2px] cursor-pointer disabled:opacity-60"
                  >
                    {!editingCategoryId && <Plus className="w-4 h-4" />}
                    <span>
                      {savingCategory
                        ? 'Saving...'
                        : editingCategoryId
                        ? 'Update Category'
                        : 'Save Category'}
                    </span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {categories.map((cat) => {
                    const meta = getCategoryStructureMeta(cat.slug);
                    const isEditing = editingCategoryId === cat.id;
                    return (
                      <div
                        key={cat.id}
                        className={`border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                          isEditing
                            ? 'border-[#C4A58B] bg-[#FAF6F1]'
                            : 'border-[#EAE3DB] bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <img
                            src={safeImageUrl(cat.cover_image)}
                            alt={cat.name}
                            className="w-16 h-16 object-cover bg-[#F4F1EC] shrink-0"
                          />
                          <div className="min-w-0 space-y-1">
                            <p className="text-[15px] font-bold text-[#1F1B18]">
                              {cat.name}{' '}
                              {cat.is_coming_soon && (
                                <span className="text-[11px] font-medium text-[#A7823B] ml-2">
                                  Coming Soon
                                </span>
                              )}
                            </p>
                            <p className="text-[12px] text-[#7A5C42]">
                              /{cat.slug} · {meta.measurementBadge}
                            </p>
                            <p className="text-[12.5px] text-[#5C534A] line-clamp-2">
                              {cat.description}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditCategory(cat)}
                            className="inline-flex items-center gap-1 border border-[#DDD5CC] bg-white hover:bg-[#FAF6F1] text-[#2B241F] text-[12px] font-medium px-3 py-1.5 rounded-[2px] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <Link
                            to={`/catalogs/${cat.slug}`}
                            className="text-[12.5px] font-semibold text-[#B89476] hover:underline"
                          >
                            View
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. COLOR SWATCHES TAB */}
            {activeTab === 'colors' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={handleCreateColor}
                  className="lg:col-span-5 border border-[#EAE3DB] p-6 space-y-3.5 bg-[#FAF8F5] h-fit"
                >
                  <h3 className="text-[17px] font-bold text-[#1F1B18]">
                    Add Fabric / Textile Color Swatch
                  </h3>
                  <p className="text-[12px] text-[#6D645C] leading-relaxed">
                    Color swatches apply to Furnishing Fabric catalogs and Home Textile
                    collections (Furniture pieces are managed standalone without fabric
                    swatch books).
                  </p>
                  <select
                    value={newColorCatalogId}
                    onChange={(e) => setNewColorCatalogId(e.target.value)}
                    className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                  >
                    {swatchCatalogs.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Color name (e.g. Royal Navy)"
                    value={newColorName}
                    onChange={(e) => setNewColorName(e.target.value)}
                    className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                  />
                  <select
                    value={newColorFamily}
                    onChange={(e) => setNewColorFamily(e.target.value)}
                    className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                  >
                    <option value="neutrals">neutrals</option>
                    <option value="blues">blues</option>
                    <option value="greens">greens</option>
                    <option value="reds">reds</option>
                    <option value="browns">browns</option>
                    <option value="grays">grays</option>
                  </select>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={newColorHex}
                      onChange={(e) => setNewColorHex(e.target.value)}
                      className="w-12 h-10 border border-[#DDD5CC]"
                    />
                    <input
                      type="text"
                      pattern="^#[0-9a-fA-F]{6}$"
                      value={newColorHex}
                      onChange={(e) => setNewColorHex(e.target.value)}
                      className="flex-1 border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="group inline-flex items-center gap-1.5 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13px] font-medium px-5 py-2.5 rounded-[2px] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save Color</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                </form>

                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {colors.map((col) => {
                    const cat = catalogs.find((c) => c.id === col.catalog_id);
                    return (
                      <div
                        key={col.id}
                        className="border border-[#EAE3DB] p-3 flex items-center gap-3"
                      >
                        <span
                          className="w-7 h-7 rounded-full border border-black/10 shrink-0"
                          style={{ backgroundColor: col.hex || '#C4A58B' }}
                        />
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-[#1F1B18] truncate">
                            {col.name}
                          </p>
                          <p className="text-[11.5px] text-[#7A7168] truncate">
                            {cat?.name} · {col.color_family}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. DESIGNS TAB */}
            {activeTab === 'designs' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <form
                  onSubmit={handleCreateDesign}
                  className="lg:col-span-5 border border-[#EAE3DB] p-6 space-y-3.5 bg-[#FAF8F5] h-fit"
                >
                  <h3 className="text-[17px] font-bold text-[#1F1B18]">
                    Add Design Variation
                  </h3>
                  <select
                    value={newDesignColorId}
                    onChange={(e) => setNewDesignColorId(e.target.value)}
                    className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                  >
                    {colors.map((col) => {
                      const cat = catalogs.find((c) => c.id === col.catalog_id);
                      return (
                        <option key={col.id} value={col.id}>
                          {cat?.name} — {col.name}
                        </option>
                      );
                    })}
                  </select>
                  <select
                    value={newDesignNumber}
                    onChange={(e) => setNewDesignNumber(e.target.value)}
                    className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                  >
                    <option value="1">Design 1</option>
                    <option value="2">Design 2</option>
                    <option value="3">Design 3</option>
                  </select>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    placeholder="Design code (e.g. VEL-NAV-01)"
                    value={newDesignCode}
                    onChange={(e) => setNewDesignCode(e.target.value)}
                    className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                  />

                  <div className="space-y-2">
                    <label className="inline-flex items-center gap-2 border border-[#DDD5CC] bg-white hover:bg-[#FAF6F1] px-3.5 py-2 text-[12.5px] font-medium text-[#2B241F] cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-[#B89476]" />
                      <span>
                        {uploadingTarget === 'design'
                          ? 'Validating & Converting...'
                          : 'Upload JPG/PNG/WebP (max 10 MB)'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            uploadAdminImage(file, 'design', (url, thumb) => {
                              setNewDesignImageUrl(url);
                              setNewDesignThumbUrl(thumb);
                            });
                          }
                        }}
                        className="sr-only"
                      />
                    </label>
                    <input
                      type="text"
                      placeholder="Or HTTPS / asset image URL (auto-generated if blank)"
                      value={newDesignImageUrl}
                      onChange={(e) => setNewDesignImageUrl(e.target.value)}
                      className="w-full border border-[#DDD5CC] bg-white px-3 py-2 text-[13.5px]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="group inline-flex items-center gap-1.5 bg-[#C4A58B] hover:bg-[#B29074] text-white text-[13px] font-medium px-5 py-2.5 rounded-[2px] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save Design</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </button>
                </form>

                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[540px] overflow-y-auto">
                  {designs.slice(0, 36).map((des) => (
                    <div
                      key={des.id}
                      className="border border-[#EAE3DB] p-2.5 flex items-center gap-3"
                    >
                      <img
                        src={safeImageUrl(des.thumbnail_url)}
                        alt={des.design_code}
                        loading="lazy"
                        className="w-12 h-12 object-cover bg-[#F4F1EC] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#1F1B18] truncate tabular-nums">
                          {des.design_code}
                        </p>
                        <p className="text-[11px] text-[#7A7168]">
                          Pattern #{des.design_number}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
