import { Card, Divider } from "antd";
import { translate } from "../../store/hooks/useMix";
import UseFileManager from "../../store/hooks/global/useFileManager";
import EntityForm, { FormColumns, SwitchRow } from "../../components/ui/EntityForm";
import { requiredName, TextField } from "../../components/ui/FormFields";
import useEntityForm from "../../components/ui/useEntityForm";

const defaults = {
    title: '',
    description: '',
    keywords: '',
    address: '',
    email: '',
    phone: '',
    google_key: '',
    instagram: '',
    facebook: '',
    youtube: '',
};

const Settings = () => {
    const form = useEntityForm({
        resource: 'settings',
        label: 'Settings',
        defaults,
        getValues: (data) => ({
            title: data.info?.title,
            description: data.info?.description,
            address: data.info?.address,
            phone: data.phone,
            email: data.email,
            instagram: data.meta?.instagram,
            facebook: data.meta?.facebook,
            youtube: data.meta?.youtube,
            keywords: data.meta?.keywords,
            google_key: data.keys?.google_key,
        }),
    });
    const { control, lang, options } = form;

    return (
        <EntityForm
            {...form.formProps}
            title="საიტის პარამეტრები"
            switches={<SwitchRow id="toAction" label="Web page Status" checked={form.status} onChange={form.setStatus} />}
            aside={
                <Card size="small">
                    <UseFileManager coverTypes={options.coverTypes} updateData={form.covers} />
                </Card>
            }
        >
            <FormColumns
                side={
                    <>
                        <TextField control={control} name="instagram" label="Instagram" />
                        <TextField control={control} name="facebook" label="FaceBook" />
                        <TextField control={control} name="youtube" label="Youtube" />
                    </>
                }
            >
                <TextField control={control} name="title" label={translate('siteName', lang)} rules={requiredName} />
                <TextField control={control} name="description" label="ვებ გვერდის აღწერა" placeholder="ვებ გვერდის მოკლე აღწერა" multiline />
                <TextField control={control} name="keywords" label="საკვანძო სიტყვები" placeholder="ბეჭდვა,მომსახურება,დეტალები" />
                <Divider titlePlacement="start">საიტის საკონტაქტო ინფორმაცია</Divider>
                <TextField control={control} name="address" label={translate('address', lang)} />
                <TextField
                    control={control}
                    name="email"
                    label={translate('email', lang)}
                    rules={{ pattern: { value: /^\S+@\S+$/i, message: 'ელ-ფოსტა არასწორია' } }}
                />
                <TextField control={control} name="phone" label={translate('phone', lang)} />
                <TextField control={control} name="google_key" label="Google Key" />
            </FormColumns>
        </EntityForm>
    );
};

export default Settings;
