import { createElement, type JSX, type SVGProps } from 'react';
import { cn } from '../lib/utils';
import { solarIcons, solarLinearDefaults, type SolarNode } from './solar-icons';

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'ref'> & {
  size?: number;
  solid?: boolean;
  strokeWidth?: number | string;
};

export type IconComponent = (props: IconProps) => JSX.Element;

const camel = (name: string) =>
  name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());

function render(nodes: SolarNode[]): JSX.Element[] {
  return nodes.map((node, index) =>
    createElement(
      node.t,
      {
        key: index,
        ...Object.fromEntries(Object.entries(node.a).map(([key, value]) => [camel(key), value])),
      },
      ...render(node.c),
    ),
  );
}

function solar(name: keyof typeof solarIcons): IconComponent {
  const icon = solarIcons[name]!;
  return function Icon({ size = 16, solid = false, strokeWidth, className, ...props }) {
    const labelled = Boolean(props['aria-label'] || props['aria-labelledby'] || props.role);
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={solid ? 'currentColor' : 'none'}
        stroke={solid ? 'none' : 'currentColor'}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={solid ? undefined : (strokeWidth ?? solarLinearDefaults['stroke-width'])}
        aria-hidden={labelled ? undefined : true}
        className={cn('icon', className)}
        {...props}
      >
        {render(solid ? icon.bold : icon.linear)}
      </svg>
    );
  };
}

export const AlertCircle = solar('AlertCircle');
export const ArrowDown = solar('ArrowDown');
export const ArrowLeft = solar('ArrowLeft');
export const ArrowRight = solar('ArrowRight');
export const ArrowUp = solar('ArrowUp');
export const ArrowUpRight = solar('ArrowUpRight');
export const Bell = solar('Bell');
export const Blocks = solar('Blocks');
export const Bold = solar('Bold');
export const Bot = solar('Bot');
export const Brain = solar('Brain');
export const Bug = solar('Bug');
export const CalendarClock = solar('CalendarClock');
export const ChartColumn = solar('ChartColumn');
export const Check = solar('Check');
export const ChevronDown = solar('ChevronDown');
export const ChevronLeft = solar('ChevronLeft');
export const ChevronRight = solar('ChevronRight');
export const ChevronUp = solar('ChevronUp');
export const Circle = solar('Circle');
export const CircleAlert = solar('CircleAlert');
export const CircleCheck = solar('CircleCheck');
export const CircleDashed = solar('CircleDashed');
export const CircleHelp = solar('CircleHelp');
export const CircleSlash = solar('CircleSlash');
export const Clock = solar('Clock');
export const Clock3 = solar('Clock3');
export const Code = solar('Code');
export const CodeXml = solar('CodeXml');
export const Copy = solar('Copy');
export const CornerUpLeft = solar('CornerUpLeft');
export const Database = solar('Database');
export const Download = solar('Download');
export const Envelope = solar('Envelope');
export const Ellipsis = solar('Ellipsis');
export const ExternalLink = solar('ExternalLink');
export const Eye = solar('Eye');
export const EyeOff = solar('EyeOff');
export const File = solar('File');
export const FileArchive = solar('FileArchive');
export const FileCode = solar('FileCode');
export const FileJson = solar('FileJson');
export const FileText = solar('FileText');
export const Filter = solar('Filter');
export const Flag = solar('Flag');
export const Folder = solar('Folder');
export const Gauge = solar('Gauge');
export const Globe = solar('Globe');
export const Globe2 = solar('Globe2');
export const Hash = solar('Hash');
export const Hourglass = solar('Hourglass');
export const Import = solar('Import');
export const Italic = solar('Italic');
export const LayoutGrid = solar('LayoutGrid');
export const Lightbulb = solar('Lightbulb');
export const Link2 = solar('Link2');
export const List = solar('List');
export const ListChecks = solar('ListChecks');
export const ListFilter = solar('ListFilter');
export const LoaderCircle = solar('LoaderCircle');
export const LockKeyhole = solar('LockKeyhole');
export const Maximize2 = solar('Maximize2');
export const MessageCircle = solar('MessageCircle');
export const MessageSquare = solar('MessageSquare');
export const MessageSquareText = solar('MessageSquareText');
export const Mic = solar('Mic');
export const Minimize2 = solar('Minimize2');
export const Minus = solar('Minus');
export const MousePointer2 = solar('MousePointer2');
export const MousePointerClick = solar('MousePointerClick');
export const PanelLeftClose = solar('PanelLeftClose');
export const PanelLeftOpen = solar('PanelLeftOpen');
export const Paperclip = solar('Paperclip');
export const PenLine = solar('PenLine');
export const Pencil = solar('Pencil');
export const Play = solar('Play');
export const Plus = solar('Plus');
export const Power = solar('Power');
export const Redo2 = solar('Redo2');
export const RefreshCw = solar('RefreshCw');
export const RotateCcw = solar('RotateCcw');
export const RotateCw = solar('RotateCw');
export const ScanSearch = solar('ScanSearch');
export const Search = solar('Search');
export const Send = solar('Send');
export const Server = solar('Server');
export const Settings = solar('Settings');
export const ShieldCheck = solar('ShieldCheck');
export const SlidersHorizontal = solar('SlidersHorizontal');
export const Smile = solar('Smile');
export const SmilePlus = solar('SmilePlus');
export const Sparkles = solar('Sparkles');
export const Split = solar('Split');
export const Square = solar('Square');
export const Sun = solar('Sun');
export const Trash2 = solar('Trash2');
export const Underline = solar('Underline');
export const Undo2 = solar('Undo2');
export const Unlink = solar('Unlink');
export const UserRound = solar('UserRound');
export const Vault = solar('Vault');
export const Workflow = solar('Workflow');
export const Wrench = solar('Wrench');
export const X = solar('X');
export const Zap = solar('Zap');
export const CreditCard = solar('CreditCard');
export const FileAudio = solar('FileAudio');
export const FileImage = solar('FileImage');
export const FileSpreadsheet = solar('FileSpreadsheet');
export const FileVideo = solar('FileVideo');
export const Gamepad2 = solar('Gamepad2');
export const Hand = solar('Hand');
export const Heart = solar('Heart');
export const Highlighter = solar('Highlighter');
export const KeyRound = solar('KeyRound');
export const Leaf = solar('Leaf');
export const ListOrdered = solar('ListOrdered');
export const MapPin = solar('MapPin');
export const Merge = solar('Merge');
export const Monitor = solar('Monitor');
export const Moon = solar('Moon');
export const Pause = solar('Pause');
export const Plane = solar('Plane');
export const Presentation = solar('Presentation');
export const Repeat = solar('Repeat');
export const Route = solar('Route');
export const Scan = solar('Scan');
export const Users = solar('Users');
export const Utensils = solar('Utensils');
export const Webhook = solar('Webhook');
