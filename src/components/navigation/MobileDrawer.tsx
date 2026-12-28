"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const NAV_LINKS = [
  { name: "New Arrivals", href: "/collection/new-arrivals" },
  { name: "Streetwear", href: "/collection/streetwear" },
  { name: "T-Shirts", href: "/shop?category=t-shirts" },
  { name: "Trousers", href: "/shop?category=trousers" },
  { name: "Outerwear", href: "/shop?category=outerwear" },
  { name: "Accessories", href: "/shop?category=accessories" },
];

const SECONDARY_LINKS = [
  { name: "About", href: "/about" },
  { name: "Blog", href: "/journal" },
  { name: "Contact Support", href: "/support" },
];

export default function MobileDrawer({ isOpen, onClose }: MobileDrawerProps) {
  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/60 z-50 lg:hidden"
            onClick={onClose}
          />
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 left-0 w-[85%] max-w-md bg-background z-50 flex flex-col lg:hidden"
          >
            <div className="flex items-center justify-between p-6 border-b border-border">
              <span className="text-xl font-bold tracking-tighter uppercase">DOPEBOY</span>
              <button onClick={onClose} className="p-2 -mr-2" aria-label="Close menu">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-6 px-6">
              <nav className="flex flex-col gap-6">
                <ul className="flex flex-col gap-4">
                  {NAV_LINKS.map((link) => (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        onClick={onClose}
                        className="flex items-center justify-between text-2xl font-medium tracking-tight hover:text-muted-foreground transition-colors"
                      >
                        {link.name}
                        <ChevronRight className="w-5 h-5 text-muted-foreground" />
                      </Link>
                    </li>
                  ))}
                </ul>

                <div className="h-px w-full bg-border my-2" />

                <ul className="flex flex-col gap-4">
                  {SECONDARY_LINKS.map((link) => (
                    <li key={link.name}>
                      <Link
                        href={link.href}
                        onClick={onClose}
                        className="text-base text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            <div className="p-6 border-t border-border bg-muted/20">
              <div className="flex flex-col gap-2">
                <button className="w-full py-3 bg-foreground text-background font-medium uppercase tracking-widest text-sm rounded-none">
                  Sign In
                </button>
                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm text-muted-foreground">Currency</span>
                  <span className="text-sm font-medium">NGN (₦)</span>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
