import { translate } from "../../../store/hooks/useMix";
import UseFileManager from "../../../store/hooks/global/useFileManager";
import UseAddedBar from "../../../store/hooks/components/useAddedBar";
import TipTapEditor from "../../../components/TipTapEditor/TipTapEditor.jsx";
import EntityForm, { FormColumns, SwitchRow } from "../../../components/ui/EntityForm";
import { FieldBlock, requiredName, requiredSlug, TextField } from "../../../components/ui/FormFields";
import useEntityForm from "../../../components/ui/useEntityForm";

const defaults = { title: '', slug: '' };

const CreateSlider = () => {
    const form = useEntityForm({
        resource: 'slider',
        label: 'Slider',
        defaults,
        textKey: 'description',
        getValues: (data) => ({
            title: data.info?.title,
            slug: data.slug,
            keywords: data.info?.keywords,
        }),
        getPayload: () => ({ data: '0' }),
    });
    const { control, lang, options } = form;

    return (
        <EntityForm
            {...form.formProps}
            title={translate(form.id ? 'editPage' : 'addSlider', lang)}
            switches={<SwitchRow id="toAction" label="Status" checked={form.status} onChange={form.setStatus} />}
            aside={<UseAddedBar name="slider" deleteUrl="slider/delete" getUrl="slider/side" />}
        >
            <FormColumns side={<UseFileManager coverTypes={options.coverTypes} updateData={form.covers} />}>
                <TextField control={control} name="title" label={translate('name', lang)} rules={requiredName} />
                <TextField control={control} name="slug" label={translate('slug', lang)} rules={requiredSlug} />
                <FieldBlock label={translate('text', lang)}>
                    <TipTapEditor content={form.text} onChange={form.setText} placeholder={translate('text', lang)} />
                </FieldBlock>
            </FormColumns>
        </EntityForm>
    );
};

export default CreateSlider;
