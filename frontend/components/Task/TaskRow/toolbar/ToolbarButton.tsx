import React, { forwardRef } from 'react';

interface ToolbarButtonProps {
    icon: React.ReactNode;
    label: string;
    onClick?: (e: React.MouseEvent) => void;
    active?: boolean;
    open?: boolean;
    // Small text/number shown next to the icon when the field has a value.
    badge?: React.ReactNode;
    tone?: 'default' | 'danger';
    // Shows the current value (icon + badge) without allowing the menu to
    // open, for read-only viewers.
    disabled?: boolean;
}

// The icon button used in the expanded row's bottom toolbar.
const ToolbarButton = forwardRef<HTMLButtonElement, ToolbarButtonProps>(
    (
        {
            icon,
            label,
            onClick,
            active,
            open,
            badge,
            tone = 'default',
            disabled = false,
        },
        ref
    ) => {
        const base =
            'inline-flex items-center gap-1 h-8 px-1.5 rounded-md text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500';
        const toneClass =
            tone === 'danger'
                ? 'text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20'
                : active || open
                  ? 'text-blue-600 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30'
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700';
        const disabledClass = disabled
            ? 'opacity-50 cursor-not-allowed hover:bg-transparent dark:hover:bg-transparent hover:text-current'
            : '';
        return (
            <button
                ref={ref}
                type="button"
                disabled={disabled}
                onClick={disabled ? undefined : onClick}
                title={label}
                aria-label={label}
                aria-haspopup={onClick ? 'dialog' : undefined}
                aria-expanded={open}
                className={`${base} ${toneClass} ${disabledClass}`}
            >
                <span className="h-4 w-4 flex-shrink-0">{icon}</span>
                {badge != null && badge !== '' && (
                    <span className="text-xs font-medium leading-4 max-w-[8rem] truncate">
                        {badge}
                    </span>
                )}
            </button>
        );
    }
);

ToolbarButton.displayName = 'ToolbarButton';

export default ToolbarButton;
