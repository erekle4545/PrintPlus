import { useState } from "react";
import { slugGenerate, toDateInput, translate } from "../../store/hooks/useMix";
import UseFileManager from "../../store/hooks/global/useFileManager";
import UseAddedBar from "../../store/hooks/components/useAddedBar";
import TipTapEditor from "../../components/TipTapEditor/TipTapEditor.jsx";
import ProductAttributes from "../../components/ProductAttributes/ProductAttributes";
import { normalizeAttributes } from "../../components/ProductAttributes/attributeTypes";
import EntityForm, { FormColumns, SwitchRow } from "../../components/ui/EntityForm";
import { DateField, FieldBlock, requiredName, requiredSlug, SelectField, TextField } from "../../components/ui/FormFields";
import useEntityForm from "../../components/ui/useEntityForm";

const defaults = { name: '', slug: '', description: '', price: '', date: '', category_id: '' };

const CreateProduct = () => {
    const [productAttributes, setProductAttributes] = useState(() => normalizeAttributes());

    const form = useEntityForm({
        resource: 'product',
        label: 'Product',
        defaults,
        textKey: 'text',
        getValues: (data) => ({
            name: data.info?.name,
            slug: data.info?.slug,
            description: data.info?.description,
            price: data.price,
            date: toDateInput(data.date),
            category_id: data.category_id,
        }),
        getPayload: () => ({ attributes: productAttributes }),
        onLoad: (data) => setProductAttributes(normalizeAttributes(data.product_attributes)),
        onReset: () => setProductAttributes(normalizeAttributes()),
    });
    const { control, lang, options, setValue } = form;

    return (
        <EntityForm
            {...form.formProps}
            title={form.id ? 'პროდუქტის რედაქტირება' : 'პროდუქტის დამატება'}
            switches={<SwitchRow id="toAction" label="Status" checked={form.status} onChange={form.setStatus} />}
            aside={<UseAddedBar name="product" deleteUrl="product/delete" getUrl="product/side" />}
        >
            <FormColumns
                side={
                    <>
                        <TextField control={control} name="price" label="ფასი" />
                        <DateField control={control} name="date" label="თარიღი" rules={{ required: 'მიუთითეთ თარიღი' }} />
                        <SelectField
                            control={control}
                            name="category_id"
                            label="აირჩიეთ კატეგორია"
                            placeholder="კატეგორია"
                            rules={{ required: 'აირჩიეთ კატეგორია' }}
                            options={(options.categories ?? []).map((item) => ({
                                value: item.id,
                                label: item.info?.title ?? `კატეგორია #${item.id}`,
                            }))}
                        />
                        <UseFileManager coverTypes={options.coverTypes} updateData={form.covers} />
                    </>
                }
            >
                <TextField
                    control={control}
                    name="name"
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

            <ProductAttributes
                value={productAttributes}
                onChange={setProductAttributes}
                includeMaterials
                includePrintTypes
            />
        </EntityForm>
    );
};

export default CreateProduct;
