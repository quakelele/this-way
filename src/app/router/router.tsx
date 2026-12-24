// Before the router, so that it hears of the "back" first.
import 'shared/lib/backGuard'
import App from "app/App";
import { QuranReader } from "features";

import {  BookmarkPage, ListenPage, MorePage, NamesPage, PrayerTimePage, SearchPage, SettingPage } from "pages";
import { QuranReaderPage } from "pages/QuranReaderPage/QuranReaderPage";
import { createBrowserRouter } from "react-router-dom";
import { ROUTE } from "shared/lib/constants";



export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [

      {
        index: true,
        element: <PrayerTimePage />,
      },
      {
        path: ROUTE.LISTEN,
        element: <ListenPage />,
      },
      {
        path: ROUTE.SEARCH,
        element: <SearchPage />,
      },
      {
        path: ROUTE.BOOKMARK,
        element: <BookmarkPage />,
      },
      {
        path: "/:id",
        element: <QuranReader />,
      },
      {
        path: ROUTE.SETTINGS,
        element: <SettingPage />,
      },
      {
        path: ROUTE.READER,
        element: <QuranReaderPage />,
      },
      {
        path: ROUTE.PRAYER,
        element: <PrayerTimePage />,
      },
      {
        path: ROUTE.NAMES,
        element: <NamesPage />,
      },
      {
        path: ROUTE.MORE,
        element: <MorePage />,
      },

    ],
  },
]);

// path="/:id" element={<ProductPage />}
