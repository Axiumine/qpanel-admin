import { graphql } from '@gql/adminResource'

/** Keeps the centre and zoom level of the datacenter map, sent after every move. */
export const SaveDatacenterMapViewDocument = graphql(`
  mutation SaveDatacenterMapView($view: DatacenterMapViewInput!) {
    saveDatacenterMapView(view: $view)
  }
`)
