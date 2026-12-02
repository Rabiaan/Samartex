import { Link } from 'react-router-dom';
import { MessageCircle, ArrowLeft } from 'lucide-react';
import { CategoryRecord } from '../types/catalog';
import { ShopDropdownHero } from '../components/ShopDropdownHero';
import { PageMeta } from '../components/PageMeta';
import { buildWhatsAppGeneralUrl } from '../lib/whatsapp';
import { RevealBlock } from '../components/MotionPrimitives';

interface HomeDecorComingSoonPageProps {
  category?: CategoryRecord | null;
}

export function HomeDecorComingSoonPage({ category }: HomeDecorComingSoonPageProps) {
  const whatsappUrl = buildWhatsAppGeneralUrl(
    "Hi Samar Tex, I'd like to be notified when your Home Decor collection launches."
  );

  return (
    <div className="bg-white min-h-[75vh]">
      <PageMeta
        title="Home Decor — Coming Soon — Samar Tex"
        description="Samar Tex Home Decor collection is launching soon. Contact us on WhatsApp for early trade & interior inquiries."
      />

      <ShopDropdownHero
        title={category?.name || 'Home Decor'}
        breadcrumbs={[
          { label: 'Catalogs', to: '/catalogs' },
          { label: category?.name || 'Home Decor' },
        ]}
      />

      <section className="max-w-[1160px] mx-auto px-6 sm:px-10 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <RevealBlock x={-20} y={0} className="lg:col-span-5">
            <div className="aspect-[0.92/1] bg-[#EAE4DC] overflow-hidden">
              <img
                src={category?.cover_image || '/assets/images/cat-decor.webp'}
                alt="Samar Tex Home Decor coming soon"
                className="w-full h-full object-cover"
              />
            </div>
          </RevealBlock>

          <RevealBlock delay={0.1} className="lg:col-span-7 space-y-5">
            <p className="text-[12.5px] uppercase tracking-[0.16em] font-semibold text-[#A7823B]">
              Coming Soon
            </p>
            <h1 className="font-main-heading text-[32px] sm:text-[44px] text-[#3B2E26] leading-tight">
              Home Decor Collection
            </h1>
            <p className="text-[15px] leading-[1.75] text-[#4E463F] max-w-[540px]">
              We are curating an architectural collection of sculptural table lamps,
              artisan ceramic vessels, and warm interior accents designed to complement
              Samar Tex furnishing fabrics.
            </p>
            <p className="text-[14px] text-[#6D645C]">
              Catalog browsing for Home Decor is not open yet. Reach out on WhatsApp for
              early lookbooks or bespoke interior pairing requests.
            </p>

            <div className="pt-4 flex flex-wrap items-center gap-4">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#1EB958] text-white text-[13.5px] font-medium px-7 py-3.5 rounded-[2px] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Inquire on WhatsApp</span>
              </a>

              <Link
                to="/catalogs"
                className="inline-flex items-center gap-2 border border-[#C4A58B] text-[#2B241F] hover:bg-[#FAF6F1] text-[13.5px] font-medium px-7 py-3.5 rounded-[2px] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Explore Active Catalogs</span>
              </Link>
            </div>
          </RevealBlock>
        </div>
      </section>
    </div>
  );
}
