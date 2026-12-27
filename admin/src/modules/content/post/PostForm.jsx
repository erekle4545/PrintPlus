import { useState } from "react";
import { slugGenerate, toDateInput, translate } from "../../../store/hooks/useMix";
import UseFileManager from "../../../store/hooks/global/useFileManager";
import UseAddedBar from "../../../store/hooks/components/useAddedBar";
import TipTapEditor from "../../../components/TipTapEditor/TipTapEditor.jsx";
import EntityForm, { FormColumns, SwitchRow } from "../../../components/ui/EntityForm";
import { DateField, FieldBlock, requiredName, requiredSlug, TextField } from "../../../components/ui/FormFields";
import SeoFields, { contentTabs } from "../../../components/ui/SeoFields";
import useEntityForm from "../../../components/ui/useEntityForm";

const defaults = { title: '', slug: '', keyword: '', description: '', created_at: '' };

/** სტატიისა და სერვისის საერთო ფორმა */
const PostForm = ({ resource, label }) => {
    const [tab, setTab] = useState('main');
    const [inMenu, setInMenu] = useState(true);
    // სერვერიდან მოსული მნიშვნელობები, რომლებიც ფორმაში არ ჩანს, მაგრამ შენახვისას უკან იგზავნება
    const [stored, setStored] = useState({ categoryId: null, showHomePage: false });

    const form = useEntityForm({
        resource,
        label,
        defaults,
        textKey: 'text',
        getValues: (data) => ({
            title: data.info?.title,
            slug: data.info?.slug,
            keywords: data.info?.keywords,
            description: data.info?.description,
            created_at: toDateInput(data.created_at),
        }),
        getPayload: (_, { isEdit }) => ({
            // ახალი სერვისი კატეგორიის გარეშე იქმნება
            ...(isEdit || resource === 'post' ? { category_id: stored.categoryId ?? '0' } : {}),
            assign_page: inMenu ? 1 : 0,
            show_home_page: stored.showHomePage,
            type: 0,
        }),
        onLoad: (data) => setStored({ categoryId: data.category_id, showHomePage: Number(data.show_home_page) === 1 }),
        onReset: () => setStored({ categoryId: null, showHomePage: false }),
    });
    const { control, lang, options, setValue } = form;

    return (
        <EntityForm
            {...form.formProps}
            title={translate(form.id ? 'editPage' : 'addPost', lang)}
            tabs={contentTabs}
            activeTab={tab}
            onTabChange={setTab}
            switches={
                <>
                    <SwitchRow id="toMenuSwitch" label="In Menu" disabled={form.id} checked={inMenu} onChange={setInMenu} />
                    <SwitchRow id="toAction" label="Status" checked={form.status} onChange={form.setStatus} />
                </>
            }
            aside={<UseAddedBar name={resource} deleteUrl={`${resource}/delete`} getUrl={`${resource}/side`} />}
        >
            <div hidden={tab !== 'main'}>
                <FormColumns
                    side={
                        <>
                            <UseFileManager coverTypes={options.coverTypes} updateData={form.covers} />
                            <DateField control={control} name="created_at" label="თარიღი" rules={{ required: 'მიუთითეთ თარიღი' }} />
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
                    <TextField control={control} name="keyword" label={translate('keywords', lang)} />
                    <TextField control={control} name="description" label={translate('description', lang)} multiline />
                    <FieldBlock label={translate('text', lang)}>
                        <TipTapEditor content={form.text} onChange={form.setText} placeholder={translate('text', lang)} />
                    </FieldBlock>
                </FormColumns>
            </div>
            <div hidden={tab !== 'seo'}>
                <SeoFields />
            </div>
        </EntityForm>
    );
};

export default PostForm;
