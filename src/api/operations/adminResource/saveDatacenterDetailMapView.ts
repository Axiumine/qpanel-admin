import { graphql } from '@gql/adminResource'

/** Keeps the centre and zoom level of the map on one datacenter's page, sent after every move. */
export const SaveDatacenterDetailMapViewDocument = graphql(`
  mutation SaveDatacenterDetailMapView($id: ID!, $view: DatacenterMapViewInput!) {
    saveDatacenterDetailMapView(id: $id, view: $view)
  }
`)
