import { cn } from "@/lib/utils";
/** Official stacked WeConnect mark + wordmark (1024×682) */
const LOGO_SRC = "/brand/weconnect-logo.png";
const LOGO_ICON_SRC = "/brand/logo-icon.svg";
const PUBLIC_SYMBOL_SRC = "/brand/weconnect-symbol.svg";
const CIRCULAR_LOGO_SRC = "/brand/logo-circular.png";
const LOGO_ASPECT = 1024 / 682;
/** Official circular artwork used in immersive authentication experiences. */
export function CircularLogo({ className, size = 64, priority = false }) {
    return (<span className={cn("relative inline-flex shrink-0 overflow-hidden rounded-full border border-white/70 bg-white", className)} style={{ width: size, height: size }}>
      {/* This static brand asset is served directly so it never waits for runtime image optimization. */}
      
      <img src={CIRCULAR_LOGO_SRC} alt="WeConnect" width={size} height={size} loading={priority ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover" draggable={false}/>
    </span>);
}
/** Transparent icon-only brand mark, without the wordmark or image background. */
export function LogoIcon({ className, size = 32 }) {
    const width = size * 1.2;
    return (<span className={cn("relative inline-block overflow-hidden shrink-0", className)} style={{ width, height: size }} aria-hidden>
      
      <img src={LOGO_ICON_SRC} alt="" className="absolute inset-0 h-full w-full object-contain" draggable={false}/>
    </span>);
}
/** Compact mark for collapsed sidebar / favicon-style slots */
export function LogoMark({ className, size = 32 }) {
    return (<span className={cn("rounded-[10px] bg-white flex items-center justify-center shrink-0 overflow-hidden border border-border/60", className)} style={{ width: size, height: size }}>
      <LogoIcon size={size * 0.78}/>
    </span>);
}
/** Fallback text wordmark when the full image isn’t used */
export function LogoWordmark({ className, inverted }) {
    return (<span className={cn("text-lg tracking-tight whitespace-nowrap", inverted ? "text-white" : "text-navy", className)}>
      <span className="font-normal">We</span>
      <span className="font-bold">Connect</span>
    </span>);
}
export function Logo({ variant = "full", className, iconSize = 32, inverted = false, }) {
    if (variant === "horizontal") {
        return (
            <span className={cn("public-brand", className)}>
              <img src={PUBLIC_SYMBOL_SRC} alt="" width="48" height="31" draggable={false}/>
              <span className="public-brand-wordmark">WeConnect</span>
            </span>
        );
    }
    if (variant === "mark") {
        return <LogoMark className={className} size={iconSize}/>;
    }
    if (variant === "icon") {
        return <LogoIcon className={className} size={iconSize}/>;
    }
    // Stacked official logo — height derived from iconSize so it fits nav bars
    const height = Math.round(iconSize * 1.45);
    const width = Math.round(height * LOGO_ASPECT);
    return (<span className={cn("inline-flex items-center justify-center shrink-0 min-w-0", inverted && "rounded-md bg-white px-1.5 py-0.5", className)}>
      
      <img src={LOGO_SRC} alt="WeConnect" width={width} height={height} className="object-contain" style={{ width, height }} draggable={false}/>
    </span>);
}
/** AI-POWERED HIRING. VERIFIED TALENT. REAL GROWTH. */
export function BrandTagline({ className, inverted }) {
    return (<p className={cn("text-[10px] sm:text-xs font-semibold tracking-[0.12em] uppercase leading-relaxed", inverted ? "text-white/80" : "text-neutral-dark", className)}>
      AI-Powered Hiring.{" "}
      <span className={inverted ? "text-teal" : "text-primary"}>
        Verified Talent.
      </span>{" "}
      Real Growth.
    </p>);
}
