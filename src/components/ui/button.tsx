import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

const MotionSlot = motion.create(Slot);

export const TACTILE_SPRING = {
  type: "spring" as const,
  stiffness: 450,
  damping: 24,
  mass: 0.7,
};

const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-bold cursor-pointer select-none transition-[color,background-color,border-color,box-shadow,opacity] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-premium hover:bg-primary/90 hover:shadow-lift",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground hover:border-primary/20",
        secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 px-6 py-2",
        sm: "h-11 sm:h-9 rounded-full px-4 text-xs",
        lg: "h-14 rounded-full px-10 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  loadingText?: React.ReactNode;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      loading = false,
      loadingText,
      disabled,
      children,
      ...props
    },
    ref,
  ) => {
    const prefersReducedMotion = useReducedMotion();
    const isDisabled = Boolean(disabled || loading);
    const isInteractive = !isDisabled && !prefersReducedMotion;

    const hoverTarget = !isInteractive
      ? undefined
      : variant === "link"
        ? { scale: 1.02 }
        : size === "icon"
          ? { scale: 1.07, y: -1 }
          : variant === "ghost"
            ? { scale: 1.02, y: -1 }
            : { scale: 1.025, y: -1.5 };

    const tapTarget = !isInteractive
      ? undefined
      : variant === "link"
        ? { scale: 0.97 }
        : size === "icon"
          ? { scale: 0.92, y: 0.5 }
          : { scale: 0.96, y: 0.5 };

    const motionProps: Partial<HTMLMotionProps<"button">> = {
      ...(hoverTarget ? { whileHover: hoverTarget } : {}),
      ...(tapTarget ? { whileTap: tapTarget } : {}),
      transition: TACTILE_SPRING,
    };

    const classes = cn(
      buttonVariants({ variant, size, className }),
      loading && "cursor-wait opacity-85",
    );

    if (asChild) {
      return (
        <MotionSlot
          ref={ref}
          className={classes}
          aria-busy={loading || undefined}
          data-loading={loading ? "true" : undefined}
          {...motionProps}
          {...(props as Record<string, unknown>)}
        >
          {children}
        </MotionSlot>
      );
    }

    return (
      <motion.button
        ref={ref}
        className={classes}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        data-loading={loading ? "true" : undefined}
        {...motionProps}
        {...(props as HTMLMotionProps<"button">)}
      >
        {loading && !prefersReducedMotion && (
          <span
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
            aria-hidden
          >
            <motion.span
              className="absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-current to-transparent opacity-15"
              initial={{ x: "0%" }}
              animate={{ x: "400%" }}
              transition={{ duration: 1.15, repeat: Infinity, ease: "easeInOut" }}
            />
          </span>
        )}
        <AnimatePresence mode="popLayout" initial={false}>
          {loading ? (
            <motion.span
              key="loading"
              className="inline-flex items-center justify-center gap-2"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <Loader2 className="size-4 animate-spin shrink-0" aria-hidden />
              {loadingText !== undefined ? <span>{loadingText}</span> : children}
            </motion.span>
          ) : (
            <motion.span
              key="idle"
              className="inline-flex items-center justify-center gap-2"
              initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              {children}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
