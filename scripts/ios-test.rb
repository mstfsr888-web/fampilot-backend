# Test hedefini yalnızca sınama sırasında projeye ekler; mağaza projesi sade kalır.
require 'xcodeproj'
p = Xcodeproj::Project.open('app/ios/App/App.xcodeproj'); app = p.targets.find { |t| t.name == 'App' }
t = p.new_target(:ui_test_bundle, 'PitirfamTest', :ios, '16.0'); g = p.main_group.new_group('PitirfamTest', '../../../test/ios'); t.add_file_references([g.new_file('PitirfamTest.swift')]); t.add_dependency(app)
t.build_configurations.each { |c| c.build_settings.merge!('PRODUCT_NAME' => '$(TARGET_NAME)', 'PRODUCT_BUNDLE_IDENTIFIER' => 'com.pitirfam.app.test', 'TEST_TARGET_NAME' => 'App', 'SWIFT_VERSION' => '5.0', 'GENERATE_INFOPLIST_FILE' => 'YES', 'TARGETED_DEVICE_FAMILY' => '1', 'CODE_SIGN_IDENTITY' => '-', 'CODE_SIGN_STYLE' => 'Manual') }
app.build_configurations.each { |c| c.build_settings.merge!('CODE_SIGN_IDENTITY' => '-', 'CODE_SIGN_STYLE' => 'Manual') if c.name == 'Debug' }
p.save; s = Xcodeproj::XCScheme.new; s.add_build_target(app); s.add_test_target(t); s.set_launch_target(app); s.save_as(p.path, 'PitirfamTest', true); puts 'test hedefi eklendi'
