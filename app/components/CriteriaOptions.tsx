import { forwardRef } from "react";
import {
    Badge, CheckIcon, ColorSwatch, type ComboboxItem, type ComboboxLikeRenderOptionInput, type ComboboxParsedItem,
    type ComboboxRenderPillInput, Group, Image, isLightColor, Pill, Stack, Text,
} from "@mantine/core";
import { findShapeImage, POKEDEX_COLORS, TYPE_COLORS } from "../util/appearance";
import type { SelectData } from "../util/criteria";
import { normalizeName } from "../util/quiz";

type OptionInput = ComboboxLikeRenderOptionInput<ComboboxItem>;

/** Keeps the options whose label contains the search, ignoring accents, capitals, spaces and punctuation. */
export function filterOptions({ options, search }: { options: ComboboxParsedItem[], search: string }): ComboboxParsedItem[] {
    const searched = normalizeName(search);
    return options.filter(option => "group" in option || normalizeName(option.label).includes(searched));
}

function findTypeStyle(typeId: string) {
    const backgroundColor = TYPE_COLORS[typeId];
    return { backgroundColor, color: isLightColor(backgroundColor) ? "black" : "white" };
}

/** The name is next to the icon or the color, so they are hidden from screen readers. */
export function ShapeIcon({ id, size = 28 }: { id: string, size?: number }) {
    return <Image src={findShapeImage(id)} alt="" w={size} h={size} />;
}

export function ColorIcon({ id, size = 18 }: { id: string, size?: number }) {
    return <ColorSwatch color={POKEDEX_COLORS[id]} size={size} aria-hidden />;
}

/** Details and description of a move or an ability, under its name. */
export function OptionDetails({ details, description }: { details?: string, description?: string }) {
    return (
        <>
            {details && <Text size="xs" c="dimmed">{details}</Text>}
            {description && <Text size="xs">{description}</Text>}
        </>
    );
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

type ChipProps = {
    label: string;
    value: string;
    icon?: React.ReactNode;
    onRemove?: () => void;
    disabled?: boolean;
};

/** A chosen criterion in the summary. Clicking it removes the criterion, when it can be removed. */
export const CriterionChip = forwardRef<HTMLButtonElement, ChipProps>(function CriterionChip(
    { label, value, icon, onRemove, disabled, ...others }, ref,
) {
    const removable = onRemove !== undefined
    return (
        <Badge
            {...others}
            ref={ref}
            // Typed as a button for the ref: a span takes the same props.
            component={(removable ? "button" : "span") as "button"}
            type={removable ? "button" : undefined}
            onClick={onRemove}
            disabled={removable && disabled}
            aria-label={removable ? `Retirer ${label} : ${value}` : undefined}
            variant="light"
            size="lg"
            radius="sm"
            tt="none"
            h="auto"
            py={4}
            leftSection={icon}
            rightSection={removable && <Text span inherit c="dimmed" aria-hidden>×</Text>}
            style={{ cursor: removable && !disabled ? "pointer" : "default" }}
            styles={{ label: { whiteSpace: "normal" } }}>
            <Text span inherit c="dimmed" fw="normal">{label}</Text>{" "}
            <Text span inherit fw={700}>{value}</Text>
        </Badge>
    );
});

export function renderDetailedOption({ option, checked }: OptionInput) {
    const { details, description } = option as SelectData[number];
    return (
        <OptionRow checked={checked}>
            <Stack gap={2}>
                <Text size="sm">{option.label}</Text>
                <OptionDetails details={details} description={description} />
            </Stack>
        </OptionRow>
    );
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
