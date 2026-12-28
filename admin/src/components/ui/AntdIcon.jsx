import { forwardRef } from 'react';
import IconBase from '@ant-design/icons/es/components/IconBase';
import {
    ArrowLeftRight, ArrowRight, ArrowUpToLine, Calendar, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft,
    ChevronsRight, ChevronUp, CircleAlert, CircleCheck, CircleQuestionMark, CircleX, Clock, Copy, CornerDownLeft, Download,
    Ellipsis, Eye, EyeOff, File, FileText, Folder, FolderOpen, Funnel, GripVertical, ImageIcon, Info, LoaderCircle, Minus,
    Paperclip, Pencil, Plus, RefreshCw, RotateCcw, RotateCw, Search, SquareMinus, SquarePlus, Star, TextAlignStart, Trash2,
    TriangleAlert, X, ZoomIn, ZoomOut,
} from 'lucide-react';

const icons = {
    bars: TextAlignStart,
    calendar: Calendar,
    'caret-down': ChevronDown,
    'caret-up': ChevronUp,
    check: Check,
    'check-circle': CircleCheck,
    'clock-circle': Clock,
    close: X,
    'close-circle': CircleX,
    copy: Copy,
    delete: Trash2,
    'double-left': ChevronsLeft,
    'double-right': ChevronsRight,
    down: ChevronDown,
    download: Download,
    edit: Pencil,
    ellipsis: Ellipsis,
    enter: CornerDownLeft,
    'exclamation-circle': CircleAlert,
    eye: Eye,
    'eye-invisible': EyeOff,
    file: File,
    'file-text': FileText,
    filter: Funnel,
    folder: Folder,
    'folder-open': FolderOpen,
    holder: GripVertical,
    'info-circle': Info,
    left: ChevronLeft,
    loading: LoaderCircle,
    minus: Minus,
    'minus-square': SquareMinus,
    'paper-clip': Paperclip,
    picture: ImageIcon,
    plus: Plus,
    'plus-square': SquarePlus,
    'question-circle': CircleQuestionMark,
    reload: RefreshCw,
    right: ChevronRight,
    'rotate-left': RotateCcw,
    'rotate-right': RotateCw,
    search: Search,
    star: Star,
    swap: ArrowLeftRight,
    'swap-right': ArrowRight,
    up: ChevronUp,
    'vertical-align-top': ArrowUpToLine,
    warning: TriangleAlert,
    'zoom-in': ZoomIn,
    'zoom-out': ZoomOut,
};

/**
 * antd-ის კომპონენტების ხატულები lucide-ით. ანაცვლებს @ant-design/icons-ის AntdIconLight-ს (იხ. vite.config),
 * ამიტომ იგივე props და კლასები აქვს, antd-ის სტილები რომ შენარჩუნდეს.
 * რაც სიაში არ არის, antd-ის ხატულით დარჩება.
 */
const AntdIcon = forwardRef(({ icon, className, spin, rotate, tabIndex, onClick, twoToneColor, ...props }, ref) => {
    const Icon = icons[icon.name];
    const style = rotate ? { transform: `rotate(${rotate}deg)` } : undefined;

    return (
        <span
            role="img"
            aria-label={icon.name}
            {...props}
            ref={ref}
            tabIndex={tabIndex ?? (onClick ? -1 : undefined)}
            onClick={onClick}
            className={['anticon', `anticon-${icon.name}`, (spin || icon.name === 'loading') && 'anticon-spin', className].filter(Boolean).join(' ')}
        >
            {Icon ? <Icon size="1em" style={style} /> : <IconBase icon={icon} style={style} />}
        </span>
    );
});

AntdIcon.displayName = 'AntdIcon';

export default AntdIcon;
