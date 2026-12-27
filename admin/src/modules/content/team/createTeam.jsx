import { Card } from "antd";
import { slugGenerate, toDateInput, translate } from "../../../store/hooks/useMix";
import UseFileManager from "../../../store/hooks/global/useFileManager";
import UseAddedBar from "../../../store/hooks/components/useAddedBar";
import TipTapEditor from "../../../components/TipTapEditor/TipTapEditor.jsx";
import EntityForm, { FormColumns, SwitchRow } from "../../../components/ui/EntityForm";
import { DateField, FieldBlock, requiredName, requiredSlug, TextField } from "../../../components/ui/FormFields";
import useEntityForm from "../../../components/ui/useEntityForm";

const defaults = { title: '', slug: '', description: '', created_at: '' };

const CreateTeam = () => {
    const form = useEntityForm({
        resource: 'team',
        label: 'Team',
        defaults,
        textKey: 'text',
        getValues: (data) => ({
            title: data.info?.title,
            slug: data.info?.slug,
            description: data.info?.description,
            created_at: toDateInput(data.created_at),
        }),
        getPayload: () => ({ data: '0' }),
    });
    const { control, lang, options, setValue } = form;

    return (
        <EntityForm
            {...form.formProps}
            title={translate(form.id ? 'editPage' : 'addTeam', lang)}
            switches={<SwitchRow id="toAction" label="Status" checked={form.status} onChange={form.setStatus} />}
            aside={
                <>
                    <Card size="small">
                        <UseFileManager coverTypes={options.coverTypes} updateData={form.covers} />
                    </Card>
                    <UseAddedBar name="team" deleteUrl="team/delete" getUrl="team/side" />
                </>
            }
        >
            <FormColumns
                side={<DateField control={control} name="created_at" label="თარიღი" rules={{ required: 'თარიღი აუცილებელია' }} />}
            >
                <TextField
                    control={control}
                    name="title"
                    label={translate('name', lang)}
                    rules={requiredName}
                    onValue={(value) => setValue('slug', slugGenerate(value))}
                />
                <TextField control={control} name="slug" label={translate('slug', lang)} rules={requiredSlug} />
                <TextField control={control} name="description" label={translate('description', lang)} multiline />
                <FieldBlock label={translate('text', lang)}>
                    <TipTapEditor content={form.text} onChange={form.setText} placeholder={translate('text', lang)} />
                </FieldBlock>
            </FormColumns>
        </EntityForm>
    );
};

export default CreateTeam;
