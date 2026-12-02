import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbCrumb {
  label: string;
  to?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbCrumb[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-[#7D756D]">
        <li>
          <Link to="/" className="hover:text-[#B89476] transition-colors">
            Home
          </Link>
        </li>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="flex items-center gap-1.5">
              <ChevronRight className="w-3.5 h-3.5 text-[#B9B0A6]" />
              {item.to && !isLast ? (
                <Link to={item.to} className="hover:text-[#B89476] transition-colors">
                  {item.label}
                </Link>
              ) : (
                <span className="text-[#2B241F] font-medium">{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
