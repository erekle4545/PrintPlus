import { useState } from "react";
import { slugGenerate, translate } from "../../store/hooks/useMix";
import UseFileManager from "../../store/hooks/global/useFileManager";
import UseAddedBar from "../../store/hooks/components/useAddedBar";
import TipTapEditor from "../../components/TipTapEditor/TipTapEditor.jsx";
import EntityForm, { FormColumns, SwitchRow } from "../../components/ui/EntityForm";
import { FieldBlock, requiredName, requiredSlug, SelectField, TextField } from "../../components/ui/FormFields";
import useEntityForm from "../../components/ui/useEntityForm";

const defaults = { title: '', slug: '', page_id: '' };

const CreateCategory = () => {
    const [inMenu, setInMenu] = useState(true);

    const form = useEntityForm({
        resource: 'category',
        label: 'Category',
        defaults,
        textKey: 'description',
        getValues: (data) => ({
            title: data.info?.title,
            slug: data.info?.slug,
            keywords: data.info?.keywords,
            page_id: data.page_id,
        }),
        getPayload: () => ({ assign_page: inMenu ? 1 : 0, data: '0' }),
    });
    const { control, lang, options, setValue } = form;

    return (
        <EntityForm
            {...form.formProps}
            title={translate(form.id ? 'editCategory' : 'addCategory', lang)}
            switches={
                <>
                    <SwitchRow id="toMenuSwitch" label="In Menu" disabled={form.id} checked={inMenu} onChange={setInMenu} />
                    <SwitchRow id="toAction" label="Status" checked={form.status} onChange={form.setStatus} />
                </>
            }
            aside={<UseAddedBar name="category" deleteUrl="category/delete" getUrl="category/side" />}
        >
            <FormColumns
                side={
                    <>
                        <SelectField
                            control={control}
                            name="page_id"
                            label="აირჩიეთ გვერდი"
                            placeholder="გვერდი"
                            options={(options.pages ?? []).map((item) => ({
                                value: item.id,
                                label: item.info?.title ?? `გვერდი #${item.id}`,
                            }))}
                        />
                        <UseFileManager coverTypes={options.coverTypes} updateData={form.covers} />
                    </>
                }
            >
                <TextField
                    control={control}
                    name="title"
                    label={translate('name', lang)}
                    rules={requiredName}
                    onValue={(value) => setValue('slug', slugGenerate(value))}
                />
                <TextField control={control} name="slug" label={translate('slug', lang)} rules={requiredSlug} />
                <FieldBlock label={translate('text', lang)}>
                    <TipTapEditor content={form.text} onChange={form.setText} placeholder={translate('text', lang)} />
                </FieldBlock>
            </FormColumns>
        </EntityForm>
    );
};

export default CreateCategory;
