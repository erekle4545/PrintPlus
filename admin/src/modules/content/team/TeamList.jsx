import React, { useContext } from "react";
import { Context } from "../../../store/context/context";
import { translate } from "../../../store/hooks/useMix";
import { RouteLinks } from "../../../store/hooks/useRouteLinks";
import EntityList from "../../../components/ui/EntityList";

const TeamList = () => {
    const { state } = useContext(Context);

    return (
        <EntityList
            resource="team"
            title={translate('allTeam', state.lang.code)}
            createLink={RouteLinks.createTeam}
        />
    );
};

export default TeamList;
