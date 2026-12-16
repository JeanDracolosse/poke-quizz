"use client";

import { Group, Stack, Text, Tooltip } from "@mantine/core";
import { type Criteria, type Criterion, type SelectData, summarizeCriteria } from "../util/criteria";
import { ColorIcon, CriterionChip, OptionDetails, ShapeIcon } from "./CriteriaOptions";

// Their chips show the details of each chosen value on hover.
const DETAILED_CRITERIA: Criterion[] = ["move", "ability"];

type Props = {
    criteria: Criteria;
    data: Record<Criterion, SelectData>;
    /** Without it, the chips can't be removed. */
    onRemove?: (criterion: Criterion) => void;
    disabled?: boolean;
};

/** Chips of the chosen criteria, with the details of moves and abilities on hover. */
export default function CriteriaSummary({ criteria, data, onRemove, disabled }: Props) {
    function renderChipIcon(criterion: Criterion) {
        const [id] = criteria[criterion]
        if (criterion === "shape") {
            return <ShapeIcon id={id} size={20} />
        }
        return criterion === "color" ? <ColorIcon id={id} size={14} /> : undefined
    }

    return (
        <Group data-summary gap="xs">
            {summarizeCriteria(criteria, data).map(({ criterion, label, value }) => {
                const chip = (
                    <CriterionChip
                        key={criterion}
                        label={label}
                        value={value}
                        icon={renderChipIcon(criterion)}
                        onRemove={onRemove && (() => onRemove(criterion))}
                        disabled={disabled} />
                )
                const options = DETAILED_CRITERIA.includes(criterion)
                    ? data[criterion].filter(option => criteria[criterion].includes(option.value))
                    : []
                return options.length === 0 ? chip : (
                    <Tooltip key={criterion} multiline w={320} withArrow label={
                        <Stack gap="xs">
                            {options.map(option => (
                                <div key={option.value}>
                                    <Text size="sm" fw={700}>{option.label}</Text>
                                    <OptionDetails details={option.details} description={option.description} />
                                </div>
                            ))}
                        </Stack>
                    }>
                        {chip}
                    </Tooltip>
                )
            })}
        </Group>
    );
}
