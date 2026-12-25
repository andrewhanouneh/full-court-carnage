using Windows.ApplicationModel.Activation;
using Windows.UI.ViewManagement;
using Windows.UI.Xaml;

namespace FullCourtCarnage
{
    sealed partial class App : Application
    {
        public App()
        {
            // Stops a white flash before the game paints its first frame.
            System.Environment.SetEnvironmentVariable("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", "FF140A26");
            InitializeComponent();
        }

        protected override void OnLaunched(LaunchActivatedEventArgs e)
        {
            // Use the whole TV. The game keeps its own HUD inside the safe area.
            ApplicationView.GetForCurrentView().SetDesiredBoundsMode(ApplicationViewBoundsMode.UseCoreWindow);
            if (Window.Current.Content == null) Window.Current.Content = new MainPage();
            Window.Current.Activate();
        }
    }
}
