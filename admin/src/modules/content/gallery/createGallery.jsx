import { slugGenerate, translate } from "../../../store/hooks/useMix";
import UseFileManager from "../../../store/hooks/global/useFileManager";
import UseAddedBar from "../../../store/hooks/components/useAddedBar";
import TipTapEditor from "../../../components/TipTapEditor/TipTapEditor.jsx";
import EntityForm, { FormColumns, SwitchRow } from "../../../components/ui/EntityForm";
import { FieldBlock, requiredName, requiredSlug, TextField } from "../../../components/ui/FormFields";
import useEntityForm from "../../../components/ui/useEntityForm";

const defaults = { title: '', slug: '', link: '' };

const CreateGallery = () => {
    const form = useEntityForm({
        resource: 'gallery',
        label: 'Gallery',
        defaults,
        textKey: 'description',
        getValues: (data) => ({
            title: data.info?.title,
            slug: data.info?.slug,
            link: data.link,
            keywords: data.info?.keywords,
        }),
        getPayload: () => ({ data: '0' }),
    });
    const { control, lang, options, setValue } = form;

    return (
        <EntityForm
            {...form.formProps}
            title={form.id ? translate('editPage', lang) : 'გალერეის დამატება'}
            switches={<SwitchRow id="toAction" label="Status" checked={form.status} onChange={form.setStatus} />}
            aside={<UseAddedBar name="gallery" deleteUrl="gallery/delete" getUrl="gallery/side" />}
        >
            <FormColumns side={<UseFileManager coverTypes={options.coverTypes} updateData={form.covers} />}>
                <TextField
                    control={control}
                    name="title"
                    label={translate('name', lang)}
                    rules={requiredName}
                    onValue={(value) => setValue('slug', slugGenerate(value))}
                />
                <TextField control={control} name="slug" label={translate('slug', lang)} rules={requiredSlug} />
                <TextField control={control} name="link" label={translate('link', lang)} />
                <FieldBlock label={translate('text', lang)}>
                    <TipTapEditor content={form.text} onChange={form.setText} placeholder={translate('text', lang)} />
                </FieldBlock>
            </FormColumns>
        </EntityForm>
    );
};

export default CreateGallery;
