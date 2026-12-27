import React, { useContext } from "react";
import { Context } from "../../store/context/context";
import { translate } from "../../store/hooks/useMix";
import { RouteLinks } from "../../store/hooks/useRouteLinks";
import EntityList from "../../components/ui/EntityList";

const PageList = () => {
    const { state } = useContext(Context);

    return (
        <EntityList
            resource="page"
            title={translate('allPage', state.lang.code)}
            createLink={RouteLinks.createPage}
            filterLabel="შაბლონი"
            filterParam="template_id"
            optionsKey="templates"
            optionLabel={(item) => item.name}
            columns={(templates) => [
                {
                    title: 'შაბლონი',
                    render: (_, item) => templates.find((e) => e.id === parseInt(item.template_id))?.name,
                },
            ]}
        />
    );
};

export default PageList;
