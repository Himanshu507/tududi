import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDownIcon } from '@heroicons/react/24/outline';
import { SizeType, SIZE_OPTIONS } from '../../entities/Task';
import { useTranslation } from 'react-i18next';

interface SizeDropdownProps {
    value: SizeType;
    onChange: (value: SizeType) => void;
    // Read-only users can still see the current size, they just cannot
    // open the menu or change it.
    disabled?: boolean;
    renderTrigger?: (opts: {
        isOpen: boolean;
        onClick: () => void;
        displayValue: string | null;
    }) => React.ReactNode;
}

const SizeDropdown: React.FC<SizeDropdownProps> = ({
    value,
    onChange,
    disabled = false,
    renderTrigger,
}) => {
    const { t } = useTranslation();

    const sizes = SIZE_OPTIONS.map((option) => ({
        value: option.value,
        label: t(
            option.labelKey,
            option.value === null ? 'Unset' : (option.value as string)
        ),
    }));

    const [isOpen, setIsOpen] = useState(false);
    const [position, setPosition] = useState({
        top: 0,
        left: 0,
        width: 0,
        openUpward: false,
    });
    const dropdownRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    const handleToggle = () => {
        if (disabled) return;

        if (!isOpen && dropdownRef.current) {
            const rect = dropdownRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            const spaceAbove = rect.top;
            const menuHeight = 180;

            const openUpward =
                spaceAbove > spaceBelow && spaceBelow < menuHeight;

            setPosition({
                top: openUpward ? rect.top - menuHeight - 8 : rect.bottom + 8,
                left: rect.left,
                width: rect.width,
                openUpward,
            });
        }
        setIsOpen(!isOpen);
    };

    const handleClickOutside = (event: MouseEvent) => {
        if (
            dropdownRef.current &&
            !dropdownRef.current.contains(event.target as Node) &&
            menuRef.current &&
            !menuRef.current.contains(event.target as Node)
        ) {
            setIsOpen(false);
        }
    };

    const handleSelect = (size: SizeType) => {
        onChange(size);
        setIsOpen(false);
    };

    useEffect(() => {
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        } else {
            document.removeEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const normalizedValue = value ?? null;
    const selectedSize = sizes.find((s) => s.value === normalizedValue);

    return (
        <div
            ref={dropdownRef}
            data-testid="size-dropdown"
            data-state={isOpen ? 'open' : 'closed'}
            className={`relative inline-block text-left ${renderTrigger ? '' : 'w-full'}`}
        >
            {renderTrigger ? (
                renderTrigger({
                    isOpen,
                    onClick: handleToggle,
                    displayValue: selectedSize ? selectedSize.label : null,
                })
            ) : (
                <button
                    type="button"
                    disabled={disabled}
                    className={`inline-flex justify-between w-full px-3 py-2 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-gray-100 border border-gray-300 dark:border-gray-900 rounded-md shadow-sm focus:outline-none ${
                        disabled ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                    onClick={handleToggle}
                >
                    <span>
                        {selectedSize
                            ? selectedSize.label
                            : t('forms.size', 'Select Size')}
                    </span>
                    <ChevronDownIcon className="w-5 h-5 text-gray-500 dark:text-gray-300" />
                </button>
            )}

            {isOpen &&
                createPortal(
                    <div
                        ref={menuRef}
                        data-portal-menu
                        className="fixed z-[10050] whitespace-nowrap bg-white dark:bg-gray-700 shadow-lg rounded-md border border-gray-200 dark:border-gray-600"
                        style={{
                            top: `${position.top}px`,
                            left: `${position.left}px`,
                            minWidth: `${Math.max(position.width, 120)}px`,
                        }}
                    >
                        {sizes.map((size) => (
                            <button
                                key={size.value || 'none'}
                                onClick={() =>
                                    handleSelect(size.value as SizeType)
                                }
                                className="flex items-center px-4 py-2 text-sm text-gray-900 dark:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-600 w-full first:rounded-t-md last:rounded-b-md"
                                data-testid={`size-option-${size.value || 'none'}`}
                                title={size.label}
                            >
                                <span>{size.label}</span>
                            </button>
                        ))}
                    </div>,
                    document.body
                )}
        </div>
    );
};

export default SizeDropdown;
