import {
    CheckIcon, ColorSwatch, type ComboboxItem, type ComboboxLikeRenderOptionInput, type ComboboxRenderPillInput, Group,
    Image, isLightColor, Pill,
} from "@mantine/core";
import { findShapeImage, POKEDEX_COLORS, TYPE_COLORS } from "../util/appearance";

type OptionInput = ComboboxLikeRenderOptionInput<ComboboxItem>;

function findTypeStyle(typeId: string) {
    const backgroundColor = TYPE_COLORS[typeId];
    return { backgroundColor, color: isLightColor(backgroundColor) ? "black" : "white" };
}

/** The name is next to the icon or the color, so they are hidden from screen readers. */
export function ShapeIcon({ id }: { id: string }) {
    return <Image src={findShapeImage(id)} alt="" w={28} h={28} />;
}

export function ColorIcon({ id }: { id: string }) {
    return <ColorSwatch color={POKEDEX_COLORS[id]} size={18} aria-hidden />;
}

function OptionRow({ checked, children }: { checked?: boolean, children: React.ReactNode }) {
    return (
        <Group gap="sm" wrap="nowrap">
            {children}
            {checked && <CheckIcon size={12} />}
        </Group>
    );
}

export function renderShapeOption({ option, checked }: OptionInput) {
    return <OptionRow checked={checked}><ShapeIcon id={option.value} />{option.label}</OptionRow>;
}

export function renderColorOption({ option, checked }: OptionInput) {
    return <OptionRow checked={checked}><ColorIcon id={option.value} />{option.label}</OptionRow>;
}

export function renderTypeOption({ option, checked }: OptionInput) {
    return <OptionRow checked={checked}><Pill style={findTypeStyle(option.value)}>{option.label}</Pill></OptionRow>;
}

export function renderTypePill({ option, onRemove, disabled }: ComboboxRenderPillInput) {
    return (
        <Pill withRemoveButton={!disabled} onRemove={onRemove} style={findTypeStyle(`${option.value}`)}>
            {option.label}
        </Pill>
    );
}
