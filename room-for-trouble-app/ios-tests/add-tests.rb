# Adds the purchase tests to the Xcode project, only on the build Mac. The project in the repo stays the plain app.
require 'xcodeproj'
project = Xcodeproj::Project.open('ios/App/App.xcodeproj')
app = project.targets.find { |t| t.name == 'App' }
tests = project.new_target(:unit_test_bundle, 'WholeLineTests', :ios, '17.0', nil, :swift)
group = project.new_group('WholeLineTests', File.expand_path('ios-tests'), :absolute)
tests.add_file_references([group.new_file('WholeLineTests.swift')])
tests.add_resources([group.new_file('WholeLine.storekit')])
tests.add_dependency(app)
tests.build_configurations.each do |c|
  # PRODUCT_NAME has to be spelled out: the gem leaves it empty, and Xcode then names the bundle ".xctest".
  c.build_settings.merge!('PRODUCT_NAME' => 'WholeLineTests', 'TEST_HOST' => '$(BUILT_PRODUCTS_DIR)/App.app/App', 'BUNDLE_LOADER' => '$(TEST_HOST)', 'SWIFT_VERSION' => '5.0',
                          'GENERATE_INFOPLIST_FILE' => 'YES', 'PRODUCT_BUNDLE_IDENTIFIER' => 'com.roomfortrouble.app.tests', 'IPHONEOS_DEPLOYMENT_TARGET' => '17.0')
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.configure_with_targets(app, tests)
scheme.save_as(project.path, 'WholeLineTests')
puts 'tests added'
