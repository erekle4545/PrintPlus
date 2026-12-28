import { useState } from "react";
import { Card } from "antd";
import { slugGenerate, translate } from "../../store/hooks/useMix";
import UseFileManager from "../../store/hooks/global/useFileManager";
import UseAddedBar from "../../store/hooks/components/useAddedBar";
import TipTapEditor from "../../components/TipTapEditor/TipTapEditor.jsx";
import EntityForm, { FormColumns, SwitchRow } from "../../components/ui/EntityForm";
import { FieldBlock, requiredName, requiredSlug, SelectField, TextField } from "../../components/ui/FormFields";
import SeoFields, { contentTabs } from "../../components/ui/SeoFields";
import MenuSwitch from "../../components/ui/MenuSwitch";
import useEntityForm from "../../components/ui/useEntityForm";

const defaults = { title: '', slug: '', description: '', template_id: '' };

const CreatePage = () => {
    const [tab, setTab] = useState('main');
    const [inMenu, setInMenu] = useState(true);
    const [menuType, setMenuType] = useState(1);
    const [showHomePage, setShowHomePage] = useState(false);

    const form = useEntityForm({
        resource: 'page',
        label: 'Page',
        defaults,
        textKey: 'text',
        getValues: (data) => ({
            title: data.info?.title,
            slug: data.info?.slug,
            keywords: data.info?.meta_keywords,
            tasks: data.tasks,
            description: data.info?.description,
            template_id: data.template_id,
        }),
        getPayload: () => ({ assign_page: inMenu ? 1 : 0, menu_type: menuType, show_home_page: showHomePage, type: 0 }),
        onLoad: (data) => setShowHomePage(parseInt(data.show_home_page) === 1),
    });
    const { control, lang, options, setValue } = form;

    return (
        <EntityForm
            {...form.formProps}
            title={translate(form.id ? 'editPage' : 'addPage', lang)}
            tabs={contentTabs}
            activeTab={tab}
            onTabChange={setTab}
            switches={
                <>
                    <MenuSwitch
                        isEdit={Boolean(form.id)}
                        checked={inMenu}
                        onChange={setInMenu}
                        position={menuType}
                        onPosition={setMenuType}
                        positions={options.menuPositions}
                    />
                    <SwitchRow id="toAction" label="Status" checked={form.status} onChange={form.setStatus} />
                </>
            }
            aside={
                <>
                    <Card size="small">
                        <UseFileManager coverTypes={options.coverTypes} updateData={form.covers} />
                    </Card>
                    <UseAddedBar name="page" deleteUrl="page/delete" getUrl="page/side" />
                </>
            }
        >
            <div hidden={tab !== 'main'}>
                <FormColumns
                    side={
                        <>
                            <SelectField
                                control={control}
                                name="template_id"
                                label="აირჩიეთ გვერდის შაბლონი"
                                placeholder="Template"
                                rules={{ required: 'აირჩიეთ გვერდის შაბლონი' }}
                                options={(options.templates ?? []).map((item) => ({ value: item.id, label: item.name }))}
                            />
                            <SwitchRow
                                id="menuSwitch"
                                label="გამოჩნდეს მთავარ გვერდზე"
                                checked={showHomePage}
                                onChange={setShowHomePage}
                            />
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

export default CreatePage;
