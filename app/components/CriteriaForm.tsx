"use client";

import {
    type Criteria, type Criterion, LABELS, MAX_LEVEL, MAX_VALUES, RANGE_LIMITS, RANGE_NAMES, RANGE_UNITS,
    type RangeCriterion, type SelectData, STAT_CRITERIA, toBound, toRange,
} from "../util/criteria";
import {
    ColorIcon, filterOptions, renderColorOption, renderDetailedOption, renderShapeOption, renderTypeOption, renderTypePill, ShapeIcon,
} from "./CriteriaOptions";
import { Group, Input, MultiSelect, NumberInput, Select, Stack, Title } from '@mantine/core';

/** Props of every select that can be searched by typing. Accents, capitals and punctuation don't matter. */
const SEARCH_PROPS = { searchable: true, filter: filterOptions, nothingFoundMessage: "Aucun résultat" };

/** Oui/Non selects: too short to be searched. */
const YES_NO_CRITERIA: Criterion[] = ["evolve", "baby", "mythical", "legendary"];

/** Props of every number input. */
const NUMBER_PROPS = { allowDecimal: false, allowNegative: false };

type Props = {
    criteria: Criteria;
    /** Options of each criterion. */
    data: Record<Criterion, SelectData>;
    onChange: (criteria: Criteria) => void;
    disabled: boolean;
};

/** The inputs of every criterion, grouped by theme. */
export default function CriteriaForm({ criteria, data, onChange, disabled }: Props) {
    function selectProps(criterion: Criterion) {
        return {
            ...(!YES_NO_CRITERIA.includes(criterion) && SEARCH_PROPS),
            label: LABELS[criterion],
            placeholder: "Sélectionner une valeur",
            data: data[criterion],
            value: criteria[criterion][0] ?? null,
            disabled,
            onChange: (value: string | null) => onChange({ ...criteria, [criterion]: value === null ? [] : [value] }),
            allowDeselect: true,
        }
    }

    function multiSelectProps(criterion: Criterion) {
        return {
            ...SEARCH_PROPS,
            label: LABELS[criterion],
            placeholder: "Sélectionner des valeurs",
            data: data[criterion],
            value: criteria[criterion],
            maxValues: MAX_VALUES[criterion],
            disabled,
            onChange: (values: string[]) => onChange({ ...criteria, [criterion]: values }),
        }
    }

    /** Props of the min (bound 0) or max (bound 1) input of a range criterion. */
    function rangeProps(criterion: RangeCriterion, bound: 0 | 1) {
        const [min = "", max = ""] = criteria[criterion]
        const { min: lowest, max: limit } = RANGE_LIMITS[criterion]
        const name = bound === 0 ? "min" : "max"
        // Heights and weights have one decimal, like in the Pokédex.
        const hasUnit = criterion in RANGE_UNITS
        return {
            ...NUMBER_PROPS,
            ...(hasUnit && { allowDecimal: true, decimalScale: 1, decimalSeparator: "," }),
            "aria-label": `${RANGE_NAMES[criterion]} ${name}`,
            placeholder: name,
            hideControls: true,
            // A number, not text: on blur, Mantine turns text into a number and calls onChange again.
            value: toBound(bound === 0 ? min : max) ?? "",
            // Each bound limits the other, so that min stays at most max.
            min: bound === 0 ? lowest : Number(min) || lowest,
            max: bound === 0 ? Number(max) || limit : limit,
            disabled,
            onChange: (value: number | string) => {
                const text = String(value)
                onChange({ ...criteria, [criterion]: bound === 0 ? toRange(text, max) : toRange(min, text) })
            },
        }
    }

    /** A min and a max input side by side, under the name of the criterion and its unit. */
    function renderRange(criterion: RangeCriterion) {
        const unit = RANGE_UNITS[criterion]
        return (
            <Input.Wrapper key={criterion} label={unit ? `${RANGE_NAMES[criterion]} (${unit})` : RANGE_NAMES[criterion]}>
                <Group grow gap="xs">
                    <NumberInput {...rangeProps(criterion, 0)} />
                    <NumberInput {...rangeProps(criterion, 1)} />
                </Group>
            </Input.Wrapper>
        )
    }

    return (
        <Stack gap="xl">
            <div>
                <Title order={3}>Combat</Title>

                <MultiSelect
                    {...multiSelectProps("type")}
                    renderOption={renderTypeOption}
                    renderPill={renderTypePill} />
                <MultiSelect {...multiSelectProps("ability")} renderOption={renderDetailedOption} />
                <MultiSelect {...multiSelectProps("move")} renderOption={renderDetailedOption} />
            </div>

            <div>
                <Title order={3}>Évolutions</Title>

                <Select {...selectProps("evolutionStage")} />
                <Select {...selectProps("evolve")} />
                <Select {...selectProps("evolutionMethod")} />
                <NumberInput
                    {...NUMBER_PROPS}
                    label={LABELS.evolutionLevel}
                    placeholder="Évolue à ce niveau exact"
                    value={toBound(criteria.evolutionLevel[0] ?? "") ?? ""}
                    onChange={value => onChange({ ...criteria, evolutionLevel: value === "" ? [] : [String(value)] })}
                    min={1}
                    max={MAX_LEVEL}
                    disabled={disabled} />
            </div>

            <div>
                <Title order={3}>Pokémon particuliers</Title>

                <Select {...selectProps("baby")} />
                <Select {...selectProps("mythical")} />
                <Select {...selectProps("legendary")} />
            </div>

            <div>
                <Title order={3}>Pokédex</Title>

                <Select {...selectProps("generation")} />
                <Select
                    {...selectProps("shape")}
                    renderOption={renderShapeOption}
                    leftSection={criteria.shape[0] && <ShapeIcon id={criteria.shape[0]} />} />
                <MultiSelect {...multiSelectProps("eggGroup")} />
                <Select {...selectProps("habitat")} />
                <Select
                    {...selectProps("color")}
                    renderOption={renderColorOption}
                    leftSection={criteria.color[0] && <ColorIcon id={criteria.color[0]} />} />
                {renderRange("height")}
                {renderRange("weight")}
            </div>

            <div>
                <Title order={3}>Statistiques</Title>

                {STAT_CRITERIA.map(renderRange)}
            </div>
        </Stack>
    );
}
